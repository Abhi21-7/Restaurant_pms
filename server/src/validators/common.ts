import { z } from 'zod';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

export const objectIdSchema = z
  .string()
  .regex(/^[a-f\d]{24}$/i, 'Invalid id');

export const dateStringSchema = z
  .string()
  .regex(DATE_RE, 'Date must be YYYY-MM-DD')
  .refine((value) => !Number.isNaN(new Date(`${value}T00:00:00Z`).getTime()), {
    message: 'Invalid date',
  });

export const timeStringSchema = z
  .string()
  .regex(TIME_RE, 'Time must be HH:mm');

export const idParamsSchema = z.object({ id: objectIdSchema });

export const tableTokenSchema = z
  .string()
  .min(8, 'Invalid table token')
  .max(120, 'Invalid table token');
