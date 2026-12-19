import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { z } from 'zod';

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

      if (schemas.params) {
        validated.params = schemas.params.parse(req.params);
      }
      if (schemas.body) {
        validated.body = schemas.body.parse(req.body);
        req.body = validated.body; // req.body is still writable in Express 5
      }
      if (schemas.query) {
        // Never reassign req.query in Express 5 (read-only getter)
        validated.query = schemas.query.parse(req.query);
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
