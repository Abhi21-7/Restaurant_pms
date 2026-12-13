import { Router } from 'express';
import { auth, requireRole } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';
import { list } from '../controllers/kitchen.controller';

export const kitchenRouter = Router();

kitchenRouter.use(auth);

kitchenRouter.get(
  '/items',
  requireRole('ADMIN', 'KITCHEN'),
  asyncHandler(list),
);
