import type { RequestHandler } from 'express';
import {
  createTable,
  getTablesOverview,
  listTables,
  updateTable,
} from '../services/table.service';
import { ok } from '../utils/apiResponse';
import { idParamsSchema } from '../validators/common';
import { createTableSchema, updateTableSchema } from '../validators/table.schema';

export const list: RequestHandler = async (req, res) => {
  const tables = await listTables(req.user!.restaurantId);
  return ok(res, tables);
};

export const overview: RequestHandler = async (req, res) => {
  const tables = await getTablesOverview(req.user!.restaurantId);
  return ok(res, tables);
};

export const create: RequestHandler = async (req, res) => {
  const input = createTableSchema.parse(req.body);
  const table = await createTable(req.user!.restaurantId, input);
  return ok(res, table, 201);
};

export const update: RequestHandler = async (req, res) => {
  const { id } = idParamsSchema.parse(req.params);
  const input = updateTableSchema.parse(req.body);
  const table = await updateTable(req.user!.restaurantId, id, input);
  return ok(res, table);
};
