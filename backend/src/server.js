
import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";

import authRouter from "./routes/auth.js";
import tasksRouter from "./routes/tasks.js";
import aiRouter from "./routes/ai.js";
import workpaceRouter from "./routes/workSpace.js";
import requireAuth from "./middleware/auth.js";
import aiRateLimiter from "./middleware/rateLimit.js";
import socketHandler from "./sockets/socketHandler.js";
import { attachSockets } from "./sockets/sockets.js";

const app = express();
const server = createServer(app);

const io = attachSockets(server);
socketHandler(io);
app.set("io", io);

// Middleware
app.use(express.json());

app.use(
    cors({
        origin: process.env.FRONTEND_ORIGIN || "http://localhost:5173"
    })
);

app.use((req, res, next) => {
    if (req.path.startsWith("/api")) {
        console.log("Internal API");
    }

    console.log("Received request:", req.method, req.path);
    next();
});

// Home route
app.get("/", (req, res) => {
    res.json({
        text: "Hello!!",
        application: "PulseWorks AI",
        status: "running"
    });
});

// Health API
app.get("/api/health", (req, res) => {
    res.json({
        application: "Pulseworks AI",
        status: "running"
    });
});

// Task routes
app.use("/api/tasks", requireAuth, tasksRouter);

// Authentication routes
app.use("/api/auth", authRouter);

// AI routes
app.use("/api/ai", requireAuth, aiRateLimiter, aiRouter);

// Workspace routes
app.use("/api/workspace", requireAuth, workpaceRouter);

// MongoDB connection and server startup
const startServer = async () => {
    try {
        const mongoUrl = process.env.MONGO_URL;

        if (!mongoUrl) {
            throw new Error(
                "MONGO_URL is missing from environment variables"
            );
        }

        await mongoose.connect(mongoUrl);

        console.log("MongoDB connected successfully");

        const PORT = process.env.PORT || 3000;

        server.listen(PORT, "0.0.0.0", () => {
            console.log(`PulseWorks AI server running on port ${PORT}`);
        });

    } catch (error) {
        console.error("Could not start application:", error.message);
        process.exit(1);
    }
};

const isMainModule =
    process.argv[1] &&
    fileURLToPath(import.meta.url) === process.argv[1];

if (isMainModule) {
    startServer();
}

export { app, server, startServer };
export default app;
