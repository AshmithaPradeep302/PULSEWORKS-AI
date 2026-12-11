import { Router } from "express";
import bcrypt from "bcrypt";
import { clearAuthCookie, createAuthToken, setAuthCookie } from "../middleware/auth.js";
import User from "../models/User.js";

const router = Router();
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

router.post("/register", async (req, res) => {
  const { name, email, password } = req.body || {};
  const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";

  if (typeof name !== "string" || !name.trim()) {
    return res.status(400).json({ message: "Please enter your name." });
  }
  if (!emailPattern.test(normalizedEmail)) {
    return res.status(400).json({ message: "Please enter a valid email address." });
  }
  if (typeof password !== "string" || password.length < 8) {
    return res.status(400).json({ message: "Password must be at least 8 characters." });
  }

  try {
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash
    });

    return res.status(201).json({
      message: "Registration successful",
      user: {
        id: user._id,
        name: user.name,
        email: user.email
      }
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "Email already registered." });
    }

    console.error("Registration failed:", error.message);
    return res.status(500).json({ message: "Could not create your account." });
  }
});

router.post("/login", async (req, res) => {
  const { email, password } = req.body || {};
  const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";

  if (!emailPattern.test(normalizedEmail) || typeof password !== "string" || !password) {
    return res.status(400).json({ message: "Please enter a valid email and password." });
  }

  try {
    const user = await User.findOne({ email: normalizedEmail }).select("+passwordHash");
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ message: "Invalid email or password." });
    }

    user.lastLogin = new Date();
    await user.save();

    const token = createAuthToken(user._id);
    setAuthCookie(res, token);

    return res.status(200).json({
      message: "Login successful",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email
      }
    });
  } catch (error) {
    console.error("Login failed:", error.message);
    return res.status(500).json({ message: "Could not sign in." });
  }
});

router.post("/logout", (_req, res) => {
  clearAuthCookie(res);
  return res.json({ message: "Logout successful" });
});

export default router;