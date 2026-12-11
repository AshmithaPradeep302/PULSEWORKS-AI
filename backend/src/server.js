import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import { createServer } from "node:http";
import { Server } from "socket.io";
import authRouter from "./routes/auth.js";
import tasksRouter from "./routes/tasks.js";
import aiRouter from "./routes/ai.js";
import workpaceRouter from "./routes/workSpace.js";
import requireAuth from "./middleware/auth.js";
import aiRateLimiter from "./middleware/rateLimit.js";
import socketAuth from "./sockets/socketAuth.js";
import socketHandler from "./sockets/socketHandler.js";

const app = express();
const server = createServer(app);
const io = new Server(server);

io.use(socketAuth);
socketHandler(io);


app.set("io", io);

// Middleware
app.use(express.json());
app.use(cors());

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
        text: "Hello!!"
    });
});

// Health API
app.get("/api/health", (req, res) => {
    res.json({
        application: "Pulseworks AI",
        status: "running"
    });
});
app.use("/api/tasks", requireAuth, tasksRouter);


// Task routes
app.use("/api/tasks", tasksRouter);
app.use("/api/auth", authRouter);
app.use("/api/ai", requireAuth, aiRateLimiter, aiRouter);
app.use("/api/workspace", requireAuth, workpaceRouter);

// MongoDB connection
mongoose.connect(process.env.MONGO_URL || "mongodb://localhost:27017/pulsework_ai")
    .then(() => {
        console.log("MongoDB connected");

        server.listen(3000, () => {
            console.log("API running at http://localhost:3000");
        });
    })
    .catch((error) => {
        console.log("Could not start application:", error.message);
    });
