import type { RequestHandler } from 'express';
import {
  createMenuItem,
  listMenuItems,
  updateMenuItem,
} from '../services/menu.service';
import { ok } from '../utils/apiResponse';
import { idParamsSchema } from '../validators/common';
import {
  createMenuItemSchema,
  menuListQuerySchema,
  updateMenuItemSchema,
} from '../validators/menuItem.schema';

export const list: RequestHandler = async (req, res) => {
  const query = menuListQuerySchema.parse(req.query);
  const items = await listMenuItems(req.user!.restaurantId, query);
  return ok(res, items);
};

export const create: RequestHandler = async (req, res) => {
  const input = createMenuItemSchema.parse(req.body);
  const item = await createMenuItem(req.user!.restaurantId, input);
  return ok(res, item, 201);
};

export const update: RequestHandler = async (req, res) => {
  const { id } = idParamsSchema.parse(req.params);
  const input = updateMenuItemSchema.parse(req.body);
  const item = await updateMenuItem(req.user!.restaurantId, id, input);
  return ok(res, item);
};
