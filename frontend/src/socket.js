import { io } from "socket.io-client";

const socket = io(import.meta.env.VITE_API_URL || undefined, {
  autoConnect: false,
  auth: {
    token: sessionStorage.getItem("token")
  }
});

export default socket;
