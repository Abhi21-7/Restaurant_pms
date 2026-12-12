import type { ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';
import { fail } from '../utils/apiResponse';
import { HttpError } from '../utils/httpError';

interface DuplicateKeyError {
  code?: number;
  keyValue?: Record<string, unknown>;
}

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof HttpError) {
    return fail(res, err.message, err.code, err.statusCode);
  }

  if (err instanceof ZodError) {
    const message = err.issues.map((issue) => issue.message).join('; ');
    return fail(res, message || 'Invalid request', 'VALIDATION_ERROR', 422);
  }

  const duplicate = err as DuplicateKeyError;
  if (duplicate?.code === 11000) {
    const field = duplicate.keyValue ? Object.keys(duplicate.keyValue).join(', ') : 'value';
    return fail(res, `Duplicate ${field}`, 'DUPLICATE_KEY', 409);
  }

  console.error(err);
  return fail(res, 'Internal server error', 'INTERNAL_ERROR', 500);
};
