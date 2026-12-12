import { Router } from 'express';
import { create, list, update } from '../controllers/menu.controller';
import { auth, requireRole } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';

export const menuRouter = Router();

menuRouter.use(auth, requireRole('ADMIN'));

menuRouter.get('/', asyncHandler(list));
menuRouter.post('/', asyncHandler(create));
menuRouter.patch('/:id', asyncHandler(update));
