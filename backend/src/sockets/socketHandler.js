import Map from "../models/wsUserMap.js";

const socketHandler = (io) => {
    io.on("connection", (socket) => {
        const userId = socket.data.userId;
        socket.join(`user:${userId}`);

        Map.find({ userId }).select("workspaceId")
            .then((memberships) => {
                memberships.forEach(({ workspaceId }) => {
                    socket.join(`workspace:${workspaceId}`);
                });
            })
            .catch((error) => {
                console.error("Could not load socket workspace memberships:", error.message);
                socket.disconnect(true);
            });

        socket.on("send message", (data) => {
            console.log("Received message:", data);
            socket.emit("receive_message", {
                response: "Message received successfully",
                data
            });
        });

        socket.on("disconnect", () => {
            console.log("A user disconnected:", socket.id);
        });
    });
};

export default socketHandler;
