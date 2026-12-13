import { Router } from 'express';
import { auth, requireRole } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';
import {
  create,
  get,
  getByOrder,
  list,
  pay,
} from '../controllers/billing.controller';

export const billingRouter = Router();

billingRouter.post(
  '/orders/:id/bill',
  auth,
  requireRole('ADMIN', 'CASHIER'),
  asyncHandler(create),
);
billingRouter.get(
  '/bills',
  auth,
  requireRole('ADMIN', 'CASHIER'),
  asyncHandler(list),
);
billingRouter.get(
  '/bills/by-order/:orderId',
  auth,
  requireRole('ADMIN', 'CASHIER', 'WAITER'),
  asyncHandler(getByOrder),
);
billingRouter.get(
  '/bills/:id',
  auth,
  requireRole('ADMIN', 'CASHIER'),
  asyncHandler(get),
);
billingRouter.post(
  '/bills/:id/payments',
  auth,
  requireRole('ADMIN', 'CASHIER'),
  asyncHandler(pay),
);
