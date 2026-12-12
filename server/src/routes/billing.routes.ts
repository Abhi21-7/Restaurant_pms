import { Router } from 'express';
import { auth } from '../middleware/auth';
import { requireRole } from '../middleware/requireRole';
import { asyncHandler } from '../utils/asyncHandler';
import {
  create,
  get,
  getByOrder,
  list,
  pay,
} from '../controllers/billing.controller';

export const billingRouter = Router();

billingRouter.use(auth);

billingRouter.post(
  '/orders/:id/bill',
  requireRole('ADMIN', 'CASHIER'),
  asyncHandler(create),
);
billingRouter.get(
  '/bills',
  requireRole('ADMIN', 'CASHIER'),
  asyncHandler(list),
);
billingRouter.get(
  '/bills/by-order/:orderId',
  requireRole('ADMIN', 'CASHIER', 'WAITER'),
  asyncHandler(getByOrder),
);
billingRouter.get(
  '/bills/:id',
  requireRole('ADMIN', 'CASHIER'),
  asyncHandler(get),
);
billingRouter.post(
  '/bills/:id/payments',
  requireRole('ADMIN', 'CASHIER'),
  asyncHandler(pay),
);
