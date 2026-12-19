import type { ErrorRequestHandler } from 'express';
import { AppError } from '../utils/AppError.js';
import { logger } from '../utils/logger.js';
// import type { ZodError } from 'zod';

export const globalErrorHandler: ErrorRequestHandler = (
  err: unknown,
  req,
  res,
  _next,
) => {
  // Default error values
  let statusCode = 500;
  let message = 'Internal Server Error';
  let isOperational = false;
  const validationErrors: Record<string, string[] | undefined> | undefined = {};

  if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
    isOperational = err.isOperational;
  } else if (err instanceof Error) {
    message = err.message;
  }

  // Use req.log if available so the correlation ID is automatically included
  const activeLogger = req.log ?? logger;
  const logPayload = {
    err,
    requestId: req.id,
    statusCode,
    isOperational,
    method: req.method,
    path: req.originalUrl,
    ...(validationErrors ? { validationErrors } : {}),
  };

  // Log unexpected errors in development or to your logger
  // if (process.env.NODE_ENV !== 'production') {
  //   // console.error('Error:', err);
  //   logger.error(logPayload, 'Unexpected error occurred');
  // }

  // if (statusCode >= 500) {
  //   logger.error(logPayload, message);
  // } else {
  //   logger.warn(logPayload, message);
  // }

  if (statusCode >= 500) {
    activeLogger.error(logPayload, message);
  } else {
    activeLogger.warn(logPayload, message);
  }

  res.status(statusCode).json({
    status: statusCode >= 500 ? 'error' : 'fail',
    requestId: req.id,
    message,
    ...(validationErrors ? { errors: validationErrors } : {}),
    ...(process.env.NODE_ENV !== 'production' && err instanceof Error
      ? { stack: err.stack }
      : { stack: 'N/A' }),
  });
};
