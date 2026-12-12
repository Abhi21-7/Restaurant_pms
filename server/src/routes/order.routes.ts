import { Router } from 'express';
import { auth } from '../middleware/auth';
import { requireRole } from '../middleware/requireRole';
import { asyncHandler } from '../utils/asyncHandler';
import {
  addItems,
  create,
  get,
  list,
  patchItem,
} from '../controllers/order.controller';
import { updateStatus } from '../controllers/orderItem.controller';

export const orderRouter = Router();
export const orderItemRouter = Router();

orderRouter.use(auth);
orderItemRouter.use(auth);

orderRouter.get(
  '/',
  requireRole('ADMIN', 'WAITER', 'CASHIER'),
  asyncHandler(list),
);
orderRouter.get(
  '/:id',
  requireRole('ADMIN', 'WAITER', 'CASHIER'),
  asyncHandler(get),
);
orderRouter.post('/', requireRole('ADMIN', 'WAITER'), asyncHandler(create));
orderRouter.post(
  '/:id/items',
  requireRole('ADMIN', 'WAITER'),
  asyncHandler(addItems),
);

orderItemRouter.patch(
  '/:id',
  requireRole('ADMIN', 'WAITER'),
  asyncHandler(patchItem),
);
orderItemRouter.patch(
  '/:id/status',
  requireRole('ADMIN', 'KITCHEN'),
  asyncHandler(updateStatus),
);
