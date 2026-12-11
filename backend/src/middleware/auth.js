import jwt from "jsonwebtoken";

const jwtSecret = process.env.JWT_SECRET;

if (process.env.NODE_ENV === "production" && !jwtSecret) {
    throw new Error("JWT_SECRET must be set in production");
}

const signingKey = jwtSecret || "some-random-long-string";
const authCookieName = "token";
const authCookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/"
};

export const setAuthCookie = (res, token) => {
    res.cookie(authCookieName, token, {
        ...authCookieOptions,
        maxAge: 24 * 60 * 60 * 1000
    });
};

export const clearAuthCookie = (res) => {
    res.clearCookie(authCookieName, authCookieOptions);
};

export const createAuthToken = (userId) => jwt.sign(
    { userId: userId.toString() },
    signingKey,
    { expiresIn: "1d" }
);

export const verifyAuthToken = (token) => jwt.verify(token, signingKey);

const requireAuth = (req, res, next) => {
    const header = req.headers.authorization; // "Bearer <token>"
    const cookieToken = req.headers.cookie
        ?.split(";")
        .map((cookie) => cookie.trim())
        .find((cookie) => cookie.startsWith(`${authCookieName}=`))
        ?.slice(authCookieName.length + 1);
    const token = (header?.startsWith("Bearer ") ? header.slice(7) : "") || cookieToken;

    if (!token) {
        return res.status(401).json({ message: "Login required" });
    }

    try {
        req.user = verifyAuthToken(token);
        next();
    } catch (err) {
        res.status(401).json({ message: "Invalid or expired token" });
    }
};

export default requireAuth;