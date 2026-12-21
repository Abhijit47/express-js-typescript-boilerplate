import { flattenError, type ZodError } from 'zod';
import { AppError } from './AppError.js';

export type ValidationSource = 'body' | 'query' | 'params';

export interface FlattenedValidationErrors {
  formErrors: string[];
  fieldErrors: Record<string, string[] | undefined>;
}

export type ValidationErrorsBySource = Partial<
  Record<ValidationSource, FlattenedValidationErrors>
>;

export class ValidationError extends AppError {
  public readonly errors: ValidationErrorsBySource;

  constructor(errors: ValidationErrorsBySource) {
    const sources = Object.keys(errors).join(', ');
    super(`Validation failed for: ${sources}`, 400, true);
    this.errors = errors;
  }

  public static fromZodError(
    source: ValidationSource,
    zodError: ZodError,
  ): ValidationError {
    return new ValidationError({
      [source]: flattenError(zodError),
    });
  }
}
