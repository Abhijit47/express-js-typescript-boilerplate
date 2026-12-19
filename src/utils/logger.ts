import pino from 'pino';
import { env } from '../config/env.js';
import { getRequestContext } from './request-context.js';

const isProduction = env.NODE_ENV === 'production';

export const logger = pino({
  transport: {
    target: 'pino-pretty',
  },
  level: env.LOG_LEVEL ?? (isProduction ? 'info' : 'debug'),
  mixin() {
    const store = getRequestContext();
    return store
      ? {
          requestId: store.requestId,
          ...(store.userId ? { userId: store.userId } : {}),
        }
      : {};
  },
  redact: {
    paths: [
      'req.headers.authorization',
      'req.headers.cookie',
      'password',
      'token',
    ],
    censor: '[REDACTED]',
  },
  ...(isProduction
    ? {}
    : {
        transport: {
          target: 'pino-pretty',
          options: {
            colorize: true,
            translateTime: 'SYS:standard',
            ignore: 'pid,hostname',
          },
        },
      }),
});
