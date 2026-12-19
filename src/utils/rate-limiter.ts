import { rateLimit } from 'express-rate-limit';
import { env } from '../config/env.js';

// General limiter for all /api routes
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: env.NODE_ENV === 'production' ? 100 : 1000,
  standardHeaders: 'draft-8', // Sends standard RateLimit headers
  legacyHeaders: false,
  handler: (req, res) => {
    res.status(429).json({
      status: 'fail',
      requestId: req.id,
      message: 'Too many requests, please try again later.',
    });
  },
});

// Stricter limiter for auth / password endpoints
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  skipSuccessfulRequests: true, // Only count failed login attempts
  handler: (req, res) => {
    res.status(429).json({
      status: 'fail',
      requestId: req.id,
      message:
        'Too many authentication attempts, please try again after 15 minutes.',
    });
  },
});
