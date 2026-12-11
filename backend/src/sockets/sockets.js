import { Server } from "socket.io";
import socketAuth from "./socketAuth.js";

export function attachSockets(httpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: process.env.FRONTEND_ORIGIN || "*"
    }
  });

  io.use(socketAuth);
  io.on("connection", (socket) => {
    socket.join(`user:${socket.data.userId}`);
  });

  return io;
}