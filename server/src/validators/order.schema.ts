import { z } from 'zod';
import { ORDER_ITEM_STATUSES, ORDER_STATUSES, ORDER_TYPES } from '../models/constants';
import { objectIdSchema } from './common';

export const orderLineSchema = z.object({
  menuItemId: objectIdSchema,
  quantity: z.number().int().min(1).max(10),
  notes: z.string().trim().max(200).optional(),
});

const orderItems = z.array(orderLineSchema).max(50).optional();

export const createOrderSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('DINE_IN'),
    tableId: objectIdSchema,
    customerName: z.string().trim().max(80).optional(),
    phone: z.string().trim().max(20).optional(),
    notes: z.string().trim().max(500).optional(),
    items: orderItems,
  }),
  z.object({
    type: z.literal('TAKEAWAY'),
    customerName: z.string().trim().min(1, 'Name is required').max(80),
    phone: z.string().trim().min(6, 'Phone is required').max(20),
    notes: z.string().trim().max(500).optional(),
    items: orderItems,
  }),
]);

export const addOrderItemsSchema = z.object({
  items: z.array(orderLineSchema).min(1, 'Add at least one item').max(50),
});

export const updateOrderItemSchema = z
  .object({
    notes: z.string().trim().max(200).optional(),
    status: z.literal('CANCELLED').optional(),
  })
  .refine((input) => input.notes !== undefined || input.status !== undefined, {
    message: 'Nothing to update',
  });

export const orderListQuerySchema = z.object({
  status: z.enum(ORDER_STATUSES).optional(),
  type: z.enum(ORDER_TYPES).optional(),
});

export const orderItemStatusSchema = z.object({
  status: z.enum(
    ORDER_ITEM_STATUSES.filter(
      (status) => status !== 'NEW' && status !== 'CANCELLED',
    ) as ['PREPARING', 'READY', 'SERVED'],
  ),
});
