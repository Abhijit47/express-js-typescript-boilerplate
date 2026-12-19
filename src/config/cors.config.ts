import type { CorsOptions } from 'cors';
import { AppError } from '../utils/AppError.js';
import { env } from './env.js';

export const corsConfig: CorsOptions = {
  origin(requestOrigin, callback) {
    // Allow requests with no origin (mobile apps, curl, server-to-server)
    if (!requestOrigin || env.CORS_ORIGINS.includes(requestOrigin)) {
      callback(null, true);
    } else {
      callback(new AppError('Not allowed by CORS', 403), false);
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-request-id'],
  exposedHeaders: ['x-request-id'],
};
