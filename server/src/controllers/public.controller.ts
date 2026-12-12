import type { RequestHandler } from 'express';
import {
  getCurrentOrder,
  getPublicMenu,
  placeOrder,
} from '../services/public.service';
import { ok } from '../utils/apiResponse';
import { tableTokenSchema } from '../validators/common';
import { placeOrderSchema } from '../validators/public.schema';

export const getMenu: RequestHandler = async (req, res) => {
  const token = tableTokenSchema.parse(req.params.token);
  const menu = await getPublicMenu(token);
  return ok(res, menu);
};

export const getOrder: RequestHandler = async (req, res) => {
  const token = tableTokenSchema.parse(req.params.token);
  const order = await getCurrentOrder(token);
  return ok(res, order);
};

export const place: RequestHandler = async (req, res) => {
  const token = tableTokenSchema.parse(req.params.token);
  const input = placeOrderSchema.parse(req.body);
  const result = await placeOrder(token, input);
  return ok(res, result, 201);
};
