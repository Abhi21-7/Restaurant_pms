import type { RequestHandler } from 'express';
import {
  getCurrentOrder,
  getPublicMenu,
  placeOrder,
} from '../services/public.service';
import {
  createPublicReservation,
  getAvailability,
} from '../services/reservation.service';
import { ok } from '../utils/apiResponse';
import { tableTokenSchema } from '../validators/common';
import { placeOrderSchema } from '../validators/public.schema';
import {
  availabilityQuerySchema,
  publicReservationSchema,
} from '../validators/reservation.schema';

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

export const availability: RequestHandler = async (req, res) => {
  const query = availabilityQuerySchema.parse(req.query);
  const result = await getAvailability(query);
  return ok(res, result);
};

export const reserve: RequestHandler = async (req, res) => {
  const input = publicReservationSchema.parse(req.body);
  const reservation = await createPublicReservation(input);
  return ok(res, reservation, 201);
};
