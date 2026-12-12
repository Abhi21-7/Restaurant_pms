import { z } from 'zod';
import { objectIdSchema } from './common';

export const placeOrderSchema = z.object({
  customerName: z.string().trim().max(80).optional(),
  items: z
    .array(
      z.object({
        menuItemId: objectIdSchema,
        quantity: z
          .number()
          .int()
          .min(1, 'Quantity must be at least 1')
          .max(10, 'Maximum quantity per item is 10'),
        notes: z.string().trim().max(200).optional(),
      }),
    )
    .min(1, 'Add at least one item')
    .max(50),
});
