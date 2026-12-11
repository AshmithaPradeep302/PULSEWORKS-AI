import { Router } from "express";
import Task from "../models/Task.js";
import { analyzeContent } from "../ai/gemini.js";

const router = Router();

router.post("/analyze", async (req, res) => {
  const { content } = req.body || {};

  if (!content || typeof content !== "string" || content.trim() === "") {
    return res.status(400).json({ error: "Content is required" });
  }

  try {
    const result = await analyzeContent(content);
    return res.json({ message: "Analyze completed", result });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: "Failed to analyze content" });
  }
});

router.post("/analyze/:id", async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ error: "Task not found" });
    }

    const result = await analyzeContent(
      `Analyze the following content and provide a summary: ${task.description || task.title}`
    );
    return res.json({ message: "Analyze completed", result });
  } catch (error) {
    console.error("Task analysis failed:", error.message);
    return res.status(500).json({ error: "Failed to analyze task" });
  }
});
export default router;
