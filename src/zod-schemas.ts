import { z } from 'zod';

export const createUserBodySchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.email(),
});

export const createUserParamsSchema = z.object({
  accountId: z.uuid(),
});

export const createUserQuerySchema = z.object({
  dryRun: z.enum(['true', 'false']).optional(),
});

export const createParamSchema = z.object({
  userId: z.string(),
});

export const querySchema = z.object({
  page: z.number().int().min(1).default(1),
  limit: z.number().int().min(1).max(100).default(10),
});

export const createUserSchema = z.object({
  email: z.email(), // Zod v4 top-level email validator
  age: z.int().min(18),
});

export type CreateUserBody = z.infer<typeof createUserBodySchema>;
