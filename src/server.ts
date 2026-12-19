import 'dotenv/config';
// import { env } from './config/env.js'; // Must run first to validate .env

import app from './app.js';
import { logger } from './utils/logger.js';

// 1. Catch synchronous uncaught exceptions before anything else runs
process.on('uncaughtException', (err: Error) => {
  logger.fatal({ err }, 'Uncaught Exception! Shutting down...');
  process.exit(1);
});

// const port = Number(env.PORT ?? 5000);
const port = Number(5000);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be an integer between 1 and 65535');
}

const server = app.listen(port, () => {
  logger.info({ port }, 'Server started successfully');
});

// 2. Catch unhandled Promise rejections and close server gracefully
process.on('unhandledRejection', (reason: unknown) => {
  logger.fatal(
    { err: reason },
    'Unhandled Rejection! Shutting down gracefully...',
  );
  server.close(() => {
    process.exit(1);
  });
});

// 3. Handle container / OS termination signals cleanly
const gracefulShutdown = (signal: string) => {
  logger.info({ signal }, 'Received shutdown signal, closing HTTP server...');
  server.close(() => {
    logger.info('HTTP server closed.');
    process.exit(0);
  });

  // Force exit if connections hang longer than 10 seconds
  setTimeout(() => {
    logger.error('Forcing shutdown after timeout');
    process.exit(1);
  }, 10_000).unref();
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));
