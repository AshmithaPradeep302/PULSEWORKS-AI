import { createHash, randomBytes } from "node:crypto";
import { Router } from "express";
import nodemailer from "nodemailer";
import mongoose from "mongoose";
import Map from "../models/wsUserMap.js";
import Task from "../models/Task.js";
import User from "../models/User.js";
import Workspace, { Announcement, WorkspaceInvitation } from "../models/workspace.js";
const router = Router();
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const userIdFrom = (req) => req.user.userId;
const workspaceRoom = (workspaceId) => `workspace:${workspaceId}`;

const sendWorkspaceInvitation = async ({ email, workspaceName, invitationUrl }) => {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, MAIL_FROM } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASSWORD || !MAIL_FROM) {
    const error = new Error("SMTP settings are not configured.");
    error.code = "SMTP_NOT_CONFIGURED";
    throw error;
  }

  const transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === "true",
    auth: { user: SMTP_USER, pass: SMTP_PASSWORD }
  });

  await transporter.sendMail({
    from: MAIL_FROM,
    to: email,
    subject: `Invitation to join ${workspaceName}`,
    text: `You have been invited to join ${workspaceName} on PulseWorks.\n\nSign in or create an account with this email address, then accept the invitation here:\n${invitationUrl}`
  });
};

const getMembership = (workspaceId, userId) => Map.findOne({ workspaceId, userId });

router.get("/", async (req, res) => {
  try {
    const memberships = await Map.find({ userId: userIdFrom(req) })
      .populate("workspaceId")
      .sort({ createdAt: -1 });
    const workspaces = memberships
      .filter((membership) => membership.workspaceId)
      .map((membership) => ({
        ...membership.workspaceId.toObject(),
        role: membership.role
          || (membership.workspaceId.userId.toString() === userIdFrom(req) ? "owner" : "member")
      }));

    return res.json({ workspaces });
  } catch (error) {
    console.error("Workspace lookup failed:", error.message);
    return res.status(500).json({ message: "Failed to load workspaces." });
  }
});

router.post(["/", "/add"], async (req, res) => {
  const name = req.body?.name ?? req.body?.content?.name;
  if (typeof name !== "string" || !name.trim()) {
    return res.status(400).json({ message: "Workspace name is required." });
  }

  try {
    const workspace = await Workspace.create({
      name: name.trim(),
      userId: userIdFrom(req)
    });
    await Map.create({
      workspaceId: workspace._id,
      userId: userIdFrom(req),
      role: "owner"
    });

    return res.status(201).json({ message: "Workspace created.", result: workspace });
  } catch (error) {
    console.error("Workspace creation failed:", error.message);
    return res.status(500).json({ message: "Failed to create workspace." });
  }
});

router.post("/invitations/accept", async (req, res) => {
  const token = req.body?.token;
  if (typeof token !== "string" || !token) {
    return res.status(400).json({ message: "Invitation token is required." });
  }

  try {
    const invitation = await WorkspaceInvitation.findOne({
      tokenHash: createHash("sha256").update(token).digest("hex"),
      acceptedAt: null,
      expiresAt: { $gt: new Date() }
    });
    if (!invitation) {
      return res.status(400).json({ message: "Invitation is invalid or expired." });
    }

    const user = await User.findById(userIdFrom(req));
    if (!user || user.email.toLowerCase() !== invitation.email) {
      return res.status(403).json({
        message: "Sign in with the email address that received this invitation."
      });
    }

    const workspace = await Workspace.findById(invitation.workspaceId);
    if (!workspace) {
      return res.status(404).json({ message: "Workspace no longer exists." });
    }

    await Map.updateOne(
      { workspaceId: workspace._id, userId: user._id },
      { $setOnInsert: { role: "member" } },
      { upsert: true }
    );
    invitation.acceptedAt = new Date();
    await invitation.save();

    const io = req.app.get("io");
    io.in(`user:${user._id}`).socketsJoin(workspaceRoom(workspace._id));
    io.to(workspaceRoom(workspace._id)).emit("workspace:member-joined", {
      workspaceId: workspace._id,
      name: user.name
    });

    return res.json({ message: "Invitation accepted.", workspace });
  } catch (error) {
    console.error("Invitation acceptance failed:", error.message);
    return res.status(500).json({ message: "Failed to accept invitation." });
  }
});

router.get("/:workspaceId", async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.workspaceId)) {
    return res.status(400).json({ message: "Invalid workspace ID." });
  }

  try {
    const membership = await getMembership(req.params.workspaceId, userIdFrom(req));
    if (!membership) {
      return res.status(404).json({ message: "Workspace not found." });
    }

    const [workspace, members] = await Promise.all([
      Workspace.findById(req.params.workspaceId),
      Map.find({ workspaceId: req.params.workspaceId })
        .populate("userId", "name email")
    ]);

    return res.json({
      workspace,
      members: members
        .filter((member) => member.userId)
        .map((member) => ({
          ...member.toObject(),
          role: member.role
            || (workspace.userId.toString() === member.userId._id.toString() ? "owner" : "member")
        }))
    });
  } catch (error) {
    console.error("Workspace details failed:", error.message);
    return res.status(500).json({ message: "Failed to load workspace." });
  }
});

router.post("/:workspaceId/invitations", async (req, res) => {
  const email = typeof req.body?.email === "string"
    ? req.body.email.trim().toLowerCase()
    : "";
  if (!emailPattern.test(email)) {
    return res.status(400).json({ message: "Enter a valid email address." });
  }
  if (!mongoose.isValidObjectId(req.params.workspaceId)) {
    return res.status(400).json({ message: "Invalid workspace ID." });
  }

  try {
    const workspace = await Workspace.findById(req.params.workspaceId);
    if (!workspace || workspace.userId.toString() !== userIdFrom(req)) {
      return res.status(404).json({ message: "Workspace not found." });
    }

    const invitedUser = await User.findOne({ email }).select("_id");
    if (invitedUser && await getMembership(workspace._id, invitedUser._id)) {
      return res.status(409).json({ message: "This person is already a workspace member." });
    }

    const token = randomBytes(32).toString("hex");
    const invitation = await WorkspaceInvitation.create({
      workspaceId: workspace._id,
      email,
      invitedBy: userIdFrom(req),
      tokenHash: createHash("sha256").update(token).digest("hex"),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    });
    const invitationUrl = new URL("/", process.env.FRONTEND_ORIGIN || "http://localhost:5173");
    invitationUrl.searchParams.set("invite", token);

    try {
      await sendWorkspaceInvitation({
        email,
        workspaceName: workspace.name,
        invitationUrl: invitationUrl.toString()
      });
    } catch (error) {
      await WorkspaceInvitation.findByIdAndDelete(invitation._id);
      console.error("Invitation email failed:", error.message);
      const status = error.code === "SMTP_NOT_CONFIGURED" ? 503 : 502;
      return res.status(status).json({
        message: error.code === "SMTP_NOT_CONFIGURED"
          ? "Email delivery is not configured."
          : "Could not send the invitation email."
      });
    }

    return res.status(201).json({
      message: `Invitation sent to ${email}.`,
      invitation: { email, expiresAt: invitation.expiresAt }
    });
  } catch (error) {
    console.error("Workspace invitation failed:", error.message);
    return res.status(500).json({ message: "Failed to send invitation." });
  }
});

router.get("/:workspaceId/tasks", async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.workspaceId)) {
    return res.status(400).json({ message: "Invalid workspace ID." });
  }

  try {
    if (!await getMembership(req.params.workspaceId, userIdFrom(req))) {
      return res.status(404).json({ message: "Workspace not found." });
    }

    const tasks = await Task.find({ workspaceId: req.params.workspaceId })
      .populate("assignedTo", "name email")
      .sort({ createdAt: -1 });
    return res.json({ tasks });
  } catch (error) {
    console.error("Workspace task lookup failed:", error.message);
    return res.status(500).json({ message: "Failed to load workspace tasks." });
  }
});

router.post("/:workspaceId/tasks", async (req, res) => {
  const { title, description = "", status, priority, dueDate = "", assignedTo } = req.body || {};
  if (typeof title !== "string" || !title.trim()) {
    return res.status(400).json({ message: "Task title is required." });
  }
  if (!mongoose.isValidObjectId(req.params.workspaceId)) {
    return res.status(400).json({ message: "Invalid workspace ID." });
  }

  try {
    if (!await getMembership(req.params.workspaceId, userIdFrom(req))) {
      return res.status(404).json({ message: "Workspace not found." });
    }

    const assigneeId = assignedTo || userIdFrom(req);
    if (!mongoose.isValidObjectId(assigneeId)) {
      return res.status(400).json({ message: "Invalid assignee." });
    }
    if (!await getMembership(req.params.workspaceId, assigneeId)) {
      return res.status(400).json({ message: "Assignee must be a workspace member." });
    }

    const assignee = await User.findById(assigneeId).select("name");
    if (!assignee) {
      return res.status(400).json({ message: "Assignee was not found." });
    }

    const task = await Task.create({
      title: title.trim(),
      description,
      status,
      priority,
      dueDate,
      owner: assignee.name,
      assignedTo: assignee._id,
      workspaceId: req.params.workspaceId
    });
    await task.populate("assignedTo", "name email");
    return res.status(201).json({ task });
  } catch (error) {
    if (error.name === "ValidationError") {
      return res.status(400).json({ message: error.message });
    }
    console.error("Workspace task creation failed:", error.message);
    return res.status(500).json({ message: "Failed to create task." });
  }
});

router.get("/:workspaceId/announcements", async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.workspaceId)) {
    return res.status(400).json({ message: "Invalid workspace ID." });
  }

  try {
    if (!await getMembership(req.params.workspaceId, userIdFrom(req))) {
      return res.status(404).json({ message: "Workspace not found." });
    }

    const announcements = await Announcement.find({ workspaceId: req.params.workspaceId })
      .populate("createdBy", "name")
      .sort({ createdAt: -1 });
    return res.json({ announcements });
  } catch (error) {
    console.error("Announcement lookup failed:", error.message);
    return res.status(500).json({ message: "Failed to load announcements." });
  }
});

router.post("/:workspaceId/announcements", async (req, res) => {
  const { title, message } = req.body || {};
  if (typeof title !== "string" || !title.trim()
      || typeof message !== "string" || !message.trim()) {
    return res.status(400).json({ message: "Announcement title and message are required." });
  }
  if (!mongoose.isValidObjectId(req.params.workspaceId)) {
    return res.status(400).json({ message: "Invalid workspace ID." });
  }

  try {
    if (!await getMembership(req.params.workspaceId, userIdFrom(req))) {
      return res.status(404).json({ message: "Workspace not found." });
    }

    const announcement = await Announcement.create({
      workspaceId: req.params.workspaceId,
      createdBy: userIdFrom(req),
      title: title.trim(),
      message: message.trim()
    });
    return res.status(201).json({ announcement });
  } catch (error) {
    if (error.name === "ValidationError") {
      return res.status(400).json({ message: error.message });
    }
    console.error("Announcement creation failed:", error.message);
    return res.status(500).json({ message: "Failed to create announcement." });
  }
});

router.post("/:workspaceId/announcements/:announcementId/publish", async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.workspaceId)
      || !mongoose.isValidObjectId(req.params.announcementId)) {
    return res.status(400).json({ message: "Invalid workspace or announcement ID." });
  }

  try {
    const [membership, announcement, workspace] = await Promise.all([
      getMembership(req.params.workspaceId, userIdFrom(req)),
      Announcement.findOne({
        _id: req.params.announcementId,
        workspaceId: req.params.workspaceId
      }),
      Workspace.findById(req.params.workspaceId)
    ]);
    if (!membership || !announcement || !workspace) {
      return res.status(404).json({ message: "Announcement not found." });
    }
    if (announcement.createdBy.toString() !== userIdFrom(req)
        && workspace.userId.toString() !== userIdFrom(req)) {
      return res.status(403).json({ message: "Only the author or workspace owner can publish this." });
    }

    if (!announcement.publishedAt) {
      announcement.publishedAt = new Date();
      await announcement.save();
    }
    const published = await announcement.populate("createdBy", "name");
    req.app.get("io").to(workspaceRoom(req.params.workspaceId))
      .emit("announcement:published", published);
    return res.json({ announcement: published });
  } catch (error) {
    console.error("Announcement publish failed:", error.message);
    return res.status(500).json({ message: "Failed to publish announcement." });
  }
});

export default router;
