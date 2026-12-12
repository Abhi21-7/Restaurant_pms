import type { RequestHandler } from 'express';
import {
  addOrderItems,
  createOrder,
  getOrderDetail,
  listOrders,
} from '../services/order.service';
import { updateOrderItem } from '../services/order.service';
import { ok } from '../utils/apiResponse';
import { idParamsSchema } from '../validators/common';
import {
  addOrderItemsSchema,
  createOrderSchema,
  orderListQuerySchema,
  updateOrderItemSchema,
} from '../validators/order.schema';

export const list: RequestHandler = async (req, res) => {
  const query = orderListQuerySchema.parse(req.query);
  const orders = await listOrders(req.user!.restaurantId, query);
  return ok(res, orders);
};

export const get: RequestHandler = async (req, res) => {
  const { id } = idParamsSchema.parse(req.params);
  const order = await getOrderDetail(req.user!.restaurantId, id);
  return ok(res, order);
};

export const create: RequestHandler = async (req, res) => {
  const input = createOrderSchema.parse(req.body);
  const order = await createOrder(req.user!.restaurantId, input);
  return ok(res, order, 201);
};

export const addItems: RequestHandler = async (req, res) => {
  const { id } = idParamsSchema.parse(req.params);
  const input = addOrderItemsSchema.parse(req.body);
  const order = await addOrderItems(req.user!.restaurantId, id, input);
  return ok(res, order);
};

export const patchItem: RequestHandler = async (req, res) => {
  const { id } = idParamsSchema.parse(req.params);
  const input = updateOrderItemSchema.parse(req.body);
  const item = await updateOrderItem(req.user!.restaurantId, id, input);
  return ok(res, item);
};
