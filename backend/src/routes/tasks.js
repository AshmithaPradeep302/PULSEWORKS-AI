import { Router } from "express";
import Task from "../models/Task.js";

const router = Router();

router.post("/", (req, res) => {
    const {
        title,
        description = "",
        status = "To do",
        owner = "Admin",
        priority = "Medium",
        dueDate = ""
    } = req.body || {};

    if (typeof title !== "string" || !title.trim()) {
        return res.status(400).json({ message: "Task title is required" });
    }

    Task.create({
        title: title.trim(),
        description,
        status,
        owner,
        priority,
        dueDate,
        userId: req.user?.userId
    })
        .then((result) => res.status(201).json(result))
        .catch((err) => {
            if (err.name === "ValidationError") {
                return res.status(400).json({ message: err.message });
            }
            return res.status(500).json({ message: "Could not create task", error: err.message });
        });
});

router.get("/", (req, res) => {
    Task.find()
        .then((result) => {
            res.json(result);
        })
        .catch((err) => {
            res.status(500).json({ message: "Could not load tasks", error: err.message });
        });
});

router.get("/:id", (req, res) => {
    Task.findById(req.params.id)
        .then((result) => {
            if (!result) {
                return res.status(404).json({ message: "Task not found" });
            }
            res.json(result);
        })
        .catch((err) => {
            res.status(400).json({ message: "Invalid task ID", error: err.message });
        });
});

router.delete("/:id", (req, res) => {
    Task.findByIdAndDelete(req.params.id)
        .then((result) => {
            if (!result) {
                return res.status(404).json({ message: "Task not found" });
            }

            // Broadcast task deletion to the workspace room
            const io = req.app.get("io");
            if (io && result.workspaceId) {
                io.to(`workspace:${result.workspaceId}`).emit("task_deleted", {
                    taskId: result._id,
                    workspaceId: result.workspaceId
                });
            }

            res.json({ message: "Deleted", deletedTask: result });
        })
        .catch((err) => {
            res.status(400).json({ message: "Could not delete task", error: err.message });
        });
});

router.post("/wsTask", (req, res) => {
    const {
        title,
        description = "",
        status = "To do",
        owner = "Admin",
        priority = "Medium",
        dueDate = "",
        workspaceId
    } = req.body;

    if (!workspaceId) {
        return res.status(400).json({ message: "workspaceId is required" });
    }

    Task.create({
        title,
        description,
        status,
        owner,
        priority,
        dueDate,
        workspaceId,
        taskVisibility: "public",
        userId: req.user?.userId || req.user?.id
    })
        .then((result) => {
            // Broadcast newly created task to everyone in the workspace room
            const io = req.app.get("io");
            if (io) {
                io.to(`workspace:${workspaceId}`).emit("task_created", result);
            }

            res.status(201).json(result);
        })
        .catch((err) => {
            res.status(400).json({ message: "Could not create task", error: err.message });
        });
});

router.put("/:id", (req, res) => {
    const { title, description, status, owner, priority, dueDate } = req.body;

    Task.findById(req.params.id)
        .then((task) => {
            if (!task) {
                res.status(404).json({ message: "Task not found" });
                return null;
            }

            task.title = title ?? task.title;
            task.description = description ?? task.description;
            task.status = status ?? task.status;
            task.owner = owner ?? task.owner;
            task.priority = priority ?? task.priority;
            task.dueDate = dueDate ?? task.dueDate;

            return task.save();
        })
        .then((task) => {
            if (task) {
                // Broadcast updated task to everyone in the workspace room
                const io = req.app.get("io");
                if (io && task.workspaceId) {
                    io.to(`workspace:${task.workspaceId}`).emit("task_updated", task);
                }

                res.json(task);
            }
        })
        .catch((err) => {
            res.status(400).json({ message: "Could not update task", error: err.message });
        });
});

export default router;
