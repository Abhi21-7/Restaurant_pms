import { Router } from 'express';
import { authRouter } from './auth.routes';
import { categoryRouter } from './category.routes';
import { healthRouter } from './health.routes';
import { menuRouter } from './menu.routes';
import { publicRouter } from './public.routes';
import { tableRouter } from './table.routes';

export const apiRouter = Router();

apiRouter.use('/health', healthRouter);
apiRouter.use('/auth', authRouter);
apiRouter.use('/categories', categoryRouter);
apiRouter.use('/menu-items', menuRouter);
apiRouter.use('/tables', tableRouter);
apiRouter.use('/public', publicRouter);
