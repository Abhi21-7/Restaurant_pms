import { randomBytes } from 'node:crypto';
import type { z } from 'zod';
import { tableRepository, type TableDTO } from '../repositories/table.repository';
import type { createTableSchema, updateTableSchema } from '../validators/table.schema';
import { HttpError } from '../utils/httpError';

export type CreateTableData = z.infer<typeof createTableSchema>;
export type UpdateTableData = z.infer<typeof updateTableSchema>;

export function listTables(restaurantId: string): Promise<TableDTO[]> {
  return tableRepository.listByRestaurant(restaurantId);
}

export function createTable(restaurantId: string, input: CreateTableData): Promise<TableDTO> {
  return tableRepository.create({
    ...input,
    active: input.active ?? true,
    qrToken: randomBytes(18).toString('base64url'),
    restaurantId,
  });
}

export async function updateTable(
  restaurantId: string,
  id: string,
  input: UpdateTableData,
): Promise<TableDTO> {
  const existing = await tableRepository.findById(id);

  if (!existing || String(existing.restaurantId) !== restaurantId) {
    throw new HttpError(404, 'Table not found', 'TABLE_NOT_FOUND');
  }

  const updated = await tableRepository.update(id, input);

  if (!updated) {
    throw new HttpError(404, 'Table not found', 'TABLE_NOT_FOUND');
  }

  return updated;
}
