import type { RequestHandler } from 'express';
import { updateOrderItemStatus } from '../services/kitchen.service';
import { ok } from '../utils/apiResponse';
import { idParamsSchema } from '../validators/common';
import { orderItemStatusSchema } from '../validators/order.schema';

export const updateStatus: RequestHandler = async (req, res) => {
  const { id } = idParamsSchema.parse(req.params);
  const input = orderItemStatusSchema.parse(req.body);
  const item = await updateOrderItemStatus(
    req.user!.restaurantId,
    id,
    input,
  );
  return ok(res, item);
};
