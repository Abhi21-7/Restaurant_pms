import type { RequestHandler } from 'express';
import {
  addPayment,
  createBill,
  getBill,
  getBillByOrder,
  listBills,
} from '../services/billing.service';
import { ok } from '../utils/apiResponse';
import { idParamsSchema, objectIdSchema } from '../validators/common';
import {
  billListQuerySchema,
  createBillSchema,
  createPaymentSchema,
} from '../validators/billing.schema';

export const create: RequestHandler = async (req, res) => {
  const { id } = idParamsSchema.parse(req.params);
  const input = createBillSchema.parse(req.body);
  const bill = await createBill(req.user!.restaurantId, id, input);
  return ok(res, bill, 201);
};

export const get: RequestHandler = async (req, res) => {
  const { id } = idParamsSchema.parse(req.params);
  const bill = await getBill(req.user!.restaurantId, id);
  return ok(res, bill);
};

export const getByOrder: RequestHandler = async (req, res) => {
  const orderId = objectIdSchema.parse(req.params.orderId);
  const bill = await getBillByOrder(req.user!.restaurantId, orderId);
  return ok(res, bill);
};

export const list: RequestHandler = async (req, res) => {
  const query = billListQuerySchema.parse(req.query);
  const bills = await listBills(req.user!.restaurantId, query);
  return ok(res, bills);
};

export const pay: RequestHandler = async (req, res) => {
  const { id } = idParamsSchema.parse(req.params);
  const input = createPaymentSchema.parse(req.body);
  const bill = await addPayment(req.user!.restaurantId, id, input);
  return ok(res, bill);
};
