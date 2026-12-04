import rateLimit from 'express-rate-limit';

export const generateRateLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too many generation requests. Please wait a minute before trying again.',
  },
});

export const authRateLimiter = rateLimit({
  windowMs: 5 * 60 * 1000, // 5 minutes
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too many access-code attempts. Please try again in a few minutes.',
  },
});
