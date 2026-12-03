const { errorResponse } = require('../utils/apiResponse');

/**
 * Lightweight, production-safe in-memory sliding window rate limiter
 * Protects against brute-force and credential-stuffing attacks without external dependencies.
 */
const createRateLimiter = ({
  windowMs = 15 * 60 * 1000, // 15 minutes
  max = 30, // max requests per windowMs
  message = 'Too many requests from this IP. Please try again later.'
}) => {
  const ipRequests = new Map();

  // Periodic cleanup of expired sliding windows
  const cleanupInterval = setInterval(() => {
    const now = Date.now();
    for (const [ip, timestamps] of ipRequests.entries()) {
      const validTimestamps = timestamps.filter((time) => now - time < windowMs);
      if (validTimestamps.length === 0) {
        ipRequests.delete(ip);
      } else {
        ipRequests.set(ip, validTimestamps);
      }
    }
  }, Math.max(windowMs, 60000));

  // Allow Node process to exit without waiting on the cleanup interval
  if (cleanupInterval.unref) {
    cleanupInterval.unref();
  }

  return (req, res, next) => {
    // In test environment, allow high threshold or explicit test trigger
    if (process.env.NODE_ENV === 'test' && !req.headers['x-test-rate-limit']) {
      return next();
    }

    const ip = req.ip || req.connection?.remoteAddress || req.headers['x-forwarded-for'] || '127.0.0.1';
    const now = Date.now();

    const requestTimes = (ipRequests.get(ip) || []).filter((time) => now - time < windowMs);

    if (requestTimes.length >= max) {
      const oldestTime = requestTimes[0];
      const resetTime = Math.ceil((windowMs - (now - oldestTime)) / 1000);

      res.setHeader('Retry-After', resetTime);
      res.setHeader('X-RateLimit-Limit', max);
      res.setHeader('X-RateLimit-Remaining', 0);

      return errorResponse(res, {
        statusCode: 429,
        code: 'RATE_LIMIT_EXCEEDED',
        message,
        details: { retryAfterSeconds: resetTime }
      });
    }

    requestTimes.push(now);
    ipRequests.set(ip, requestTimes);

    res.setHeader('X-RateLimit-Limit', max);
    res.setHeader('X-RateLimit-Remaining', Math.max(0, max - requestTimes.length));

    next();
  };
};

// Sensitive endpoints limiter (login, registration)
const authLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: 'Too many authentication attempts. Please try again in 15 minutes.'
});

// General API limiter
const apiLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 1000,
  message: 'API rate limit exceeded. Please slow down your requests.'
});

module.exports = {
  createRateLimiter,
  authLimiter,
  apiLimiter
};
