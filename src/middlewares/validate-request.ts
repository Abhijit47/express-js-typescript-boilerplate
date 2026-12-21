import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { z } from 'zod';
import { ValidationError } from '../utils/ValidationError.js';

interface RequestSchemas<
  TParams extends z.ZodType = z.ZodType,
  TBody extends z.ZodType = z.ZodType,
  TQuery extends z.ZodType = z.ZodType,
> {
  params?: TParams;
  body?: TBody;
  query?: TQuery;
}

export interface ValidatedRequest<TParams, TBody, TQuery> extends Request {
  validated: {
    params: TParams;
    body: TBody;
    query: TQuery;
  };
}

export const validateRequest = <
  TParams extends z.ZodType = z.ZodType,
  TBody extends z.ZodType = z.ZodType,
  TQuery extends z.ZodType = z.ZodType,
>(
  schemas: RequestSchemas<TParams, TBody, TQuery>,
): RequestHandler => {
  return (req: Request, _res: Response, next: NextFunction) => {
    try {
      const validated: Record<string, unknown> = {};
      const errors: Record<string, unknown> = {};

      if (schemas.params) {
        const result = schemas.params.safeParse(req.params);
        if (result.success) {
          validated.params = result.data;
        } else {
          errors.params = z.flattenError(result.error);
        }
      }

      if (schemas.body) {
        const result = schemas.body.safeParse(req.body ?? {});
        if (result.success) {
          validated.body = result.data;
          req.body = result.data; // Writable in Express 5
        } else {
          errors.body = z.flattenError(result.error);
        }
      }

      if (schemas.query) {
        const result = schemas.query.safeParse(req.query);
        if (result.success) {
          // Never reassign req.query in Express 5 (read-only getter)
          validated.query = result.data;
        } else {
          errors.query = z.flattenError(result.error);
        }
      }

      if (Object.keys(errors).length > 0) {
        next(new ValidationError(errors));
        return;
      }

      req.validated = validated;
      next();
    } catch (err) {
      next(err);
    }
  };
};

export const createTypedHandler = <
  TParams extends z.ZodType = z.ZodType<Record<string, string>>,
  TBody extends z.ZodType = z.ZodType<unknown>,
  TQuery extends z.ZodType = z.ZodType<Record<string, unknown>>,
>(
  schemas: RequestSchemas<TParams, TBody, TQuery>,
  handler: (
    req: ValidatedRequest<z.infer<TParams>, z.infer<TBody>, z.infer<TQuery>>,
    res: Response,
    next: NextFunction,
  ) => void | Promise<void>,
): RequestHandler[] => {
  return [validateRequest(schemas), handler as unknown as RequestHandler];
};
