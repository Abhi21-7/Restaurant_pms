import { Router } from 'express';
import { auth } from '../middleware/auth';
import { requireRole } from '../middleware/requireRole';
import { asyncHandler } from '../utils/asyncHandler';
import { list } from '../controllers/kitchen.controller';

export const kitchenRouter = Router();

kitchenRouter.use(auth);

kitchenRouter.get(
  '/items',
  requireRole('ADMIN', 'KITCHEN'),
  asyncHandler(list),
);
