import { io } from "socket.io-client";

const socket = io({
    autoConnect: false,
    auth: {
        token: sessionStorage.getItem("token")
    }
});
export default socket;