const rateLimit = require('express-rate-limit');

/**
 * Strict rate limiter for AI analysis endpoints.
 * 20 requests per 10 minutes per user.
 */
const analysisLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 20,
  keyGenerator: (req) => req.user?.uid || req.ip,
  message: { error: 'Analysis rate limit exceeded. Please wait a few minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
});

/**
 * Rate limiter for repo scanner (expensive GitHub API + AI calls).
 * 5 requests per 10 minutes per user.
 */
const repoLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 5,
  keyGenerator: (req) => req.user?.uid || req.ip,
  message: { error: 'Repo scan rate limit exceeded. Please wait a few minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
});

module.exports = { analysisLimiter, repoLimiter };
