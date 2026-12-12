import { Router } from 'express';
import { create, list, update } from '../controllers/category.controller';
import { auth, requireRole } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';

export const categoryRouter = Router();

categoryRouter.use(auth, requireRole('ADMIN'));

categoryRouter.get('/', asyncHandler(list));
categoryRouter.post('/', asyncHandler(create));
categoryRouter.patch('/:id', asyncHandler(update));
