import type { RequestHandler } from 'express';
import { pinoHttp } from 'pino-http';

import { logger } from '../utils/logger.js';
import { requestContext } from '../utils/request-context.js';

const pinoMiddleware = pinoHttp({
  logger,
  genReqId: (req) => req.id,
  customLogLevel: (_req, res, err) => {
    if (res.statusCode >= 500 || err) return 'error';
    if (res.statusCode >= 400) return 'warn';
    return 'info';
  },
  customSuccessMessage: (req, res) =>
    `${req.method} ${req.url} completed (${res.statusCode})`,
  customErrorMessage: (req, res, err) =>
    `${req.method} ${req.url} failed (${res.statusCode}): ${err.message}`,
});

export const httpLogger: RequestHandler = (req, res, next) => {
  const existingId = req.headers['x-request-id'];
  const requestId =
    typeof existingId === 'string' && existingId.length > 0
      ? existingId
      : crypto.randomUUID();

  req.id = requestId;
  res.setHeader('x-request-id', requestId);

  requestContext.run({ requestId }, () => {
    pinoMiddleware(req, res, next);
  });
};

// export const httpLogger = pinoHttp({
//   logger,
//   genReqId: (req, res) => {
//     const existingId = req.headers['x-request-id'];
//     const requestId =
//       typeof existingId === 'string' && existingId.length > 0
//         ? existingId
//         : crypto.randomUUID();

//     // Echo the ID back to the client for easier debugging
//     res.setHeader('x-request-id', requestId);
//     return requestId;
//   },
//   customLogLevel: (_req, res, err) => {
//     if (res.statusCode >= 500 || err) return 'error';
//     if (res.statusCode >= 400) return 'warn';
//     return 'info';
//   },
//   customSuccessMessage: (req, res) =>
//     `${req.method} ${req.url} completed (${res.statusCode})`,
//   customErrorMessage: (req, res, err) =>
//     `${req.method} ${req.url} failed (${res.statusCode}): ${err.message}`,
// });
