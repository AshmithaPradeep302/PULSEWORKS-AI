import mongoose from "mongoose";
import Map from "../models/wsUserMap.js";
import Task from "../models/Task.js";

export const isWorkspaceMember = async (workspaceId, userId) => {
  if (!mongoose.Types.ObjectId.isValid(workspaceId)) {
    return false;
  }

  return Boolean(await Map.exists({
    WorkspaceId: workspaceId,
    UserId: userId
  }));
};

export const findAccessibleTask = async (taskId, userId) => {
  const task = await Task.findById(taskId);
  if (!task) {
    return null;
  }

  if (task.workspaceId) {
    return await isWorkspaceMember(task.workspaceId, userId) ? task : null;
  }

  return task.userId.toString() === userId.toString() ? task : null;
};