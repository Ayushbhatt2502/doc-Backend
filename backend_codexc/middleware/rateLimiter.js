const rateLimit = require('express-rate-limit');

// Convert env variables safely to numbers
const RATE_LIMIT_WINDOW = Number(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000;
const RATE_LIMIT_MAX = Number(process.env.RATE_LIMIT_MAX) || 100;

// Global API limiter
const limiter = rateLimit({
  windowMs: RATE_LIMIT_WINDOW, 
  max: RATE_LIMIT_MAX, // 100 requests 
  standardHeaders: true,
  legacyHeaders: false,

  handler: (req, res) => {
    return res.status(429).json({
      success: false,
      message: 'Too many requests, please try again later.'
    });
  }
});

// Stricter limiter for verification requests
const verificationLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 5, // 5 requests per hour
  standardHeaders: true,
  legacyHeaders: false,

  handler: (req, res) => {
    return res.status(429).json({
      success: false,
      message: 'Too many verification requests, please try again later.'
    });
  }
});

module.exports = { limiter, verificationLimiter };