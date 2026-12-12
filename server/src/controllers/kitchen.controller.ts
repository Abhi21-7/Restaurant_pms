import type { RequestHandler } from 'express';
import { listKitchenItems } from '../services/kitchen.service';
import { ok } from '../utils/apiResponse';

export const list: RequestHandler = async (req, res) => {
  const groups = await listKitchenItems(req.user!.restaurantId);
  return ok(res, groups);
};
