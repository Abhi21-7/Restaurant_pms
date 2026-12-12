import type { RequestHandler } from 'express';
import {
  createCategory,
  listCategories,
  updateCategory,
} from '../services/category.service';
import { ok } from '../utils/apiResponse';
import {
  createCategorySchema,
  updateCategorySchema,
} from '../validators/category.schema';
import { idParamsSchema } from '../validators/common';

export const list: RequestHandler = async (req, res) => {
  const categories = await listCategories(req.user!.restaurantId, true);
  return ok(res, categories);
};

export const create: RequestHandler = async (req, res) => {
  const input = createCategorySchema.parse(req.body);
  const category = await createCategory(req.user!.restaurantId, input);
  return ok(res, category, 201);
};

export const update: RequestHandler = async (req, res) => {
  const { id } = idParamsSchema.parse(req.params);
  const input = updateCategorySchema.parse(req.body);
  const category = await updateCategory(req.user!.restaurantId, id, input);
  return ok(res, category);
};
