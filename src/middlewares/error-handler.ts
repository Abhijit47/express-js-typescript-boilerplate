import type { ErrorRequestHandler } from 'express';
import { flattenError, ZodError } from 'zod';
import { AppError } from '../utils/AppError.js';
import { logger } from '../utils/logger.js';
import {
  ValidationError,
  type ValidationErrorsBySource,
} from '../utils/ValidationError.js';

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
  let validationErrors: ValidationErrorsBySource | undefined;

  if (err instanceof ValidationError) {
    statusCode = err.statusCode;
    message = err.message;
    isOperational = err.isOperational;
    validationErrors = err.errors;
  } else if (err instanceof ZodError) {
    statusCode = 400;
    message = 'Validation failed';
    isOperational = true;
    validationErrors = { body: flattenError(err) };
  } else if (err instanceof AppError) {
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
