import jwt from "jsonwebtoken";

const socketAuth = (socket, next) => {
  const token = socket.handshake.auth?.token;
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    return next(new Error("Authentication is not configured."));
  }
  if (!token) {
    return next(new Error("Authentication required."));
  }

  try {
    const user = jwt.verify(token, secret);
    const userId = typeof user === "object" && (user.userId || user.sub);
    if (typeof userId !== "string") {
      return next(new Error("Invalid authentication token."));
    }

    socket.data.userId = userId;
    return next();
  } catch {
    return next(new Error("Invalid or expired authentication token."));
  }
};

export default socketAuth;

