import { z } from 'zod';
import { PAYMENT_MODES } from '../models/constants';
import { dateStringSchema } from './common';

export const createBillSchema = z.object({
  discountPaise: z.number().int().min(0).optional(),
});

export const createPaymentSchema = z.object({
  amountPaise: z.number().int().positive('Amount must be greater than zero'),
  mode: z.enum(PAYMENT_MODES),
});

export const billListQuerySchema = z.object({
  date: dateStringSchema.optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
});
