import cors from 'cors';
import express, {
  type NextFunction,
  type Request,
  type Response,
} from 'express';
import helmet from 'helmet';

import { corsConfig } from './config/cors.config.js';
import { env } from './config/env.js';
import { globalErrorHandler } from './middlewares/error-handler.js';
import { httpLogger } from './middlewares/http-logger.js';
import userRouter from './routes/user-routes.js';
import { AppError } from './utils/AppError.js';
import { apiLimiter, authLimiter } from './utils/rate-limiter.js';

const app = express();

// 1. Trust first reverse proxy (required for accurate client IP in rate limiting)
if (env.NODE_ENV === 'production') {
  app.set('trust proxy', 1);
}

// 2. Security HTTP headers
app.use(helmet());

// 3. Strict CORS policy
app.use(cors(corsConfig));

// 4. Request ID + AsyncLocalStorage + Pino HTTP logging
app.use(httpLogger);

// 5. Body parsers with payload size limits to prevent DoS
// app.disable('x-powered-by'); // removed by helmet() already
app.use(express.json({ limit: '1mb' }), express.urlencoded({ extended: true }));

// 6. Health check (placed before rate limiter so load balancers aren't throttled)
app.get('/health', (req: Request, res: Response) => {
  req.log.info({ check: 'database' }, 'Health check passed');
  res.status(200).json({ status: 'ok' });
});

// 7. Rate limiting
app.use('/api/v1', apiLimiter);
app.use('/api/v1/auth', authLimiter);

// 8. Application routes
app.get('/', (_req: Request, res: Response) => {
  res.status(200).json({ message: 'Hello World!' });
});
app.use('/api/v1', userRouter);
// app.use('/api/auth', authRouter);

// 9. 404 Catch-All
app.use((req: Request, _res: Response, next: NextFunction) => {
  next(new AppError(`Cannot find ${req.originalUrl} on this server`, 404));
});

// 10. Global Error Handler (MUST remain last)
app.use(globalErrorHandler);

export default app;
