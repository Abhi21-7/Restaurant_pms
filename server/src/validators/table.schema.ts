import { z } from 'zod';

export const createTableSchema = z.object({
  number: z.number().int().min(1, 'Table number must be at least 1'),
  capacity: z.number().int().min(1).max(30),
  section: z.string().trim().min(1, 'Section is required').max(60),
  active: z.boolean().optional(),
});

export const updateTableSchema = createTableSchema.partial();
