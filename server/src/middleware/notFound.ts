import type { RequestHandler } from 'express';
import { fail } from '../utils/apiResponse';

export const notFound: RequestHandler = (req, res) => {
  return fail(res, `Route not found: ${req.method} ${req.originalUrl}`, 'NOT_FOUND', 404);
};
