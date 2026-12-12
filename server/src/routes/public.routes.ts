import { Router } from 'express';
import {
  availability,
  getMenu,
  getOrder,
  place,
  reserve,
} from '../controllers/public.controller';
import { asyncHandler } from '../utils/asyncHandler';
import {
  publicOrderLimiter,
  publicReadLimiter,
} from '../utils/rateLimiters';

export const publicRouter = Router();

publicRouter.get('/table/:token', publicReadLimiter, asyncHandler(getMenu));
publicRouter.get('/table/:token/order', publicReadLimiter, asyncHandler(getOrder));
publicRouter.post('/table/:token/orders', publicOrderLimiter, asyncHandler(place));
publicRouter.get('/availability', publicReadLimiter, asyncHandler(availability));
publicRouter.post('/reservations', publicOrderLimiter, asyncHandler(reserve));
