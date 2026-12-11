import Map from "../models/wsUserMap.js";

const workspaceHandler = () => {
    joinRoom = async (userId, workspaceId) => {
        const isvalid = await Map.findById({ userId: userId, workspaceId: workspaceId });
        if(!isvalid) {
            return new Error("User is not a member of the workspace");
        }
        io.in(`user${userId}`).socketsJoin(`workspace:${workspaceId}`);
    }

    const leaveRoom = async (userId, workspaceId) => {
        const isValid = await Map.findOne({ userId: userId, workspaceId: workspaceId });
        if (!isValid) {
            return new Error("User imember of the workspace,remove them to remove them from the room");
        }
        io.in(`user${userId}`).socketsLeave(`workspace:${workspaceId}`);
    }


    broadCastEvent = (workspaceId, eventType, metaData) => {
        io.to(`workspace:${workspaceId}`).emit(eventType, metaData);

    }       
    
    return {
        joinRoom,
        leaveRoom,
        broadCastEvent

    }



}