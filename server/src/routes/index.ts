import { Router } from 'express';
import { authRouter } from './auth.routes';
import { billingRouter } from './billing.routes';
import { categoryRouter } from './category.routes';
import { dashboardRouter } from './dashboard.routes';
import { healthRouter } from './health.routes';
import { kitchenRouter } from './kitchen.routes';
import { menuRouter } from './menu.routes';
import { orderItemRouter, orderRouter } from './order.routes';
import { publicRouter } from './public.routes';
import { reservationRouter } from './reservation.routes';
import { tableRouter } from './table.routes';

export const apiRouter = Router();

apiRouter.use('/health', healthRouter);
apiRouter.use('/auth', authRouter);
apiRouter.use('/categories', categoryRouter);
apiRouter.use('/menu-items', menuRouter);
apiRouter.use('/tables', tableRouter);
apiRouter.use('/orders', orderRouter);
apiRouter.use('/order-items', orderItemRouter);
apiRouter.use('/kitchen', kitchenRouter);
apiRouter.use('/reservations', reservationRouter);
apiRouter.use('/dashboard', dashboardRouter);
apiRouter.use('/', billingRouter);
apiRouter.use('/public', publicRouter);
