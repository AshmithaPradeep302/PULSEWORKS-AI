import { Router } from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import User from "../models/User.js";

const router = Router();
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const bcryptRounds = 12;

const publicUser = (user) => ({
  id: user._id.toString(),
  name: user.name,
  email: user.email
});

router.post(["/signup", "/register"], (req, res) => {
  const { name, email, password } = req.body || {};
  const cleanName = typeof name === "string" ? name.trim() : "";
  const cleanEmail = typeof email === "string" ? email.trim().toLowerCase() : "";

  if (!cleanName || cleanName.length > 80) {
    return res.status(400).json({
      message: "Name is required and must be 80 characters or fewer."
    });
  }
  if (!emailPattern.test(cleanEmail)) {
    return res.status(400).json({ message: "Enter a valid email address." });
  }
  if (
    typeof password !== "string"
    || password.length < 8
    || Buffer.byteLength(password, "utf8") > 72
  ) {
    return res.status(400).json({ message: "Password must be 8-72 bytes long." });
  }

  bcrypt.hash(password, bcryptRounds)
    .then((passwordHash) => User.create({
      name: cleanName,
      email: cleanEmail,
      passwordHash
    }))
    .then((user) => res.status(201).json({
      message: "Account created",
      user: publicUser(user)
    }))
    .catch((error) => {
      if (error.code === 11000) {
        return res.status(409).json({
          message: "An account with this email already exists."
        });
      }
      if (error.name === "ValidationError") {
        return res.status(400).json({ message: error.message });
      }

      console.error("Account registration failed:", error.message);
      return res.status(500).json({ message: "Could not create the account." });
    });
});

router.post("/login", (req, res) => {
  const { email, password } = req.body || {};
  const cleanEmail = typeof email === "string"
    ? email.trim().toLowerCase()
    : "";

  if (
    !emailPattern.test(cleanEmail)
    || typeof password !== "string"
    || Buffer.byteLength(password, "utf8") > 72
  ) {
    return res.status(400).json({ message: "Enter a valid email and password." });
  }
  if (!process.env.JWT_SECRET) {
    console.error("Account sign-in failed: JWT_SECRET is not configured.");
    return res.status(500).json({ message: "Authentication is not configured." });
  }

  User.findOne({ email: cleanEmail })
    .select("+passwordHash")
    .then((user) => {
      if (!user) {
        return res.status(401).json({ message: "Invalid email or password." });
      }

      return bcrypt.compare(password, user.passwordHash)
        .then((isValid) => {
          if (!isValid) {
            return res.status(401).json({ message: "Invalid email or password." });
          }

          return res.json({
            message: "Sign-in successful",
            token: jwt.sign(
              { userId: user._id.toString() },
              process.env.JWT_SECRET,
              { expiresIn: "1h" }
            ),
            user: publicUser(user)
          });
        });
    })
    .catch((error) => {
      console.error("Account sign-in failed:", error.message);
      return res.status(500).json({ message: "Could not sign in." });
    });
});

export default router;
