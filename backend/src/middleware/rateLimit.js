import { rateLimit } from "express-rate-limit";

const aiRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 5,
  keyGenerator: (req) => req.user.userId,
  handler: (req, res, next, options) => {
    res.status(options.statusCode).json({
      message: "Too many requests, please try again later."
    });
  },
});

export default aiRateLimiter;