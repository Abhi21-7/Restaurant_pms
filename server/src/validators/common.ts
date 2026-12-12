import { z } from 'zod';

export const objectIdSchema = z
  .string()
  .regex(/^[a-f\d]{24}$/i, 'Invalid id');

export const idParamsSchema = z.object({ id: objectIdSchema });

export const tableTokenSchema = z
  .string()
  .min(8, 'Invalid table token')
  .max(120, 'Invalid table token');
