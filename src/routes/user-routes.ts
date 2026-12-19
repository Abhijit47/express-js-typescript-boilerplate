import express from 'express';

import { createTypedHandler } from '../middlewares/validate-request.js';
import {
  createParamSchema,
  createUserSchema,
  querySchema,
} from '../zod-schemas.js';

const router = express.Router();

// set a base path for all routes in this router

router.get('/users', (_req, res) => {
  res.status(200).json({ message: 'User route is working!' });
});

router.post(
  '/users',
  ...createTypedHandler(
    {
      params: createParamSchema,
      query: querySchema,
      body: createUserSchema,
    },
    (req, res) => {
      // ✅ req.validated.params.userId is strictly typed as string
      const { userId } = req.validated.params;
      // ✅ req.validated.query.page is strictly typed as number (and coerced!)
      const { page } = req.validated.query;
      // ✅ Automatically inferred: req.body is { email: string; age: number }
      req.log.info(
        { email: req.validated.body.email, page, userId },
        'Creating new user',
      );
      res.status(201).json({ status: 'success', requestId: req.id });
    },
  ),
);

export default router;
