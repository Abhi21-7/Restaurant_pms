import { Router } from 'express';
import { auth, requireRole } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';
import {
  create,
  list,
  reassign,
  updateStatus,
} from '../controllers/reservation.controller';

export const reservationRouter = Router();

reservationRouter.use(auth);

reservationRouter.get(
  '/',
  requireRole('ADMIN', 'WAITER'),
  asyncHandler(list),
);
reservationRouter.post(
  '/',
  requireRole('ADMIN', 'WAITER'),
  asyncHandler(create),
);
reservationRouter.patch(
  '/:id/status',
  requireRole('ADMIN', 'WAITER'),
  asyncHandler(updateStatus),
);
reservationRouter.patch(
  '/:id/table',
  requireRole('ADMIN', 'WAITER'),
  asyncHandler(reassign),
);
