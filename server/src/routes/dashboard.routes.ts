import { Router } from 'express';
import { auth, requireRole } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';
import { get } from '../controllers/dashboard.controller';

export const dashboardRouter = Router();

dashboardRouter.use(auth);

dashboardRouter.get(
  '/',
  requireRole('ADMIN'),
  asyncHandler(get),
);
