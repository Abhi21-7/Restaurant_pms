import { z } from 'zod';
import { dateStringSchema, objectIdSchema, timeStringSchema } from './common';

const phoneSchema = z
  .string()
  .trim()
  .min(6, 'Phone number is required')
  .max(20);

export const availabilityQuerySchema = z.object({
  date: dateStringSchema,
  partySize: z.coerce.number().int().min(1).max(30),
});

export const publicReservationSchema = z.object({
  date: dateStringSchema,
  startTime: timeStringSchema,
  partySize: z.number().int().min(1).max(30),
  name: z.string().trim().min(1, 'Name is required').max(80),
  phone: phoneSchema,
  notes: z.string().trim().max(500).optional(),
});

export const staffReservationSchema = publicReservationSchema.extend({
  tableId: objectIdSchema.optional(),
});

export const reservationStatusSchema = z.object({
  status: z.enum(['SEATED', 'COMPLETED', 'CANCELLED', 'NO_SHOW']),
});

export const reassignReservationSchema = z.object({
  tableId: objectIdSchema,
});

export const reservationListQuerySchema = z.object({
  date: dateStringSchema.optional(),
});
