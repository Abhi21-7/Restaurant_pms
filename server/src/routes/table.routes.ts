import { Router } from 'express';
import { create, list, update } from '../controllers/table.controller';
import { auth, requireRole } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';

export const tableRouter = Router();

tableRouter.use(auth);

tableRouter.get('/', requireRole('ADMIN', 'WAITER'), asyncHandler(list));
tableRouter.post('/', requireRole('ADMIN'), asyncHandler(create));
tableRouter.patch('/:id', requireRole('ADMIN'), asyncHandler(update));
