import { z } from 'zod';
import { objectIdSchema } from './common';

export const createMenuItemSchema = z.object({
  categoryId: objectIdSchema,
  name: z.string().trim().min(1, 'Name is required').max(120),
  description: z.string().trim().max(600).optional(),
  pricePaise: z.number().int('Price must be in paise').min(0),
  isVeg: z.boolean(),
  available: z.boolean(),
  prepTimeMin: z.number().int().min(0).max(240),
  imageUrl: z.string().trim().url('Invalid image URL').max(500).optional(),
});

export const updateMenuItemSchema = createMenuItemSchema.partial();

export const menuListQuerySchema = z.object({
  categoryId: objectIdSchema.optional(),
  search: z.string().trim().max(100).optional(),
  available: z
    .enum(['true', 'false'])
    .transform((value) => value === 'true')
    .optional(),
});
