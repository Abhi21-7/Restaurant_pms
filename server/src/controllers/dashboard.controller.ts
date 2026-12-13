import type { RequestHandler } from 'express';
import { getDashboard } from '../services/dashboard.service';
import { ok } from '../utils/apiResponse';

export const get: RequestHandler = async (req, res) => {
  const dashboard = await getDashboard(req.user!.restaurantId);
  return ok(res, dashboard);
};
