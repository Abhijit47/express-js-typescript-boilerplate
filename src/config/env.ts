import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'production', 'test'])
    .default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  LOG_LEVEL: z
    .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace'])
    .optional(),
  DATABASE_URL: z.url(),
  JWT_SECRET: z.string().min(32),
  ENABLE_SWAGGER: z.stringbool().default(false),
  CORS_ORIGINS: z
    .string()
    .default('["http://localhost:3000"]')
    .transform((val, ctx) => {
      try {
        const parsed: unknown = JSON.parse(val);
        if (
          !Array.isArray(parsed) ||
          !parsed.every((item) => typeof item === 'string')
        ) {
          ctx.addIssue({
            code: 'custom',
            message: 'CORS_ORIGINS must be a JSON array of strings',
          });
          return z.NEVER;
        }
        return parsed.map((origin) => origin.trim());
      } catch {
        ctx.addIssue({
          code: 'custom',
          message: 'CORS_ORIGINS must be valid JSON',
        });
        return z.NEVER;
      }
    }),
  // Add more environment variables and their validation rules as needed
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error(
    'Invalid environment variables:',
    z.flattenError(parsed.error).fieldErrors,
  );
  process.exit(1);
}

export const env = parsed.data;
