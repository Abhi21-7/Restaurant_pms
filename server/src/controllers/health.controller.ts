import type { RequestHandler } from 'express';
import { getHealthStatus } from '../services/health.service';
import { ok } from '../utils/apiResponse';

export const health: RequestHandler = (_req, res) => {
  return ok(res, getHealthStatus());
};
