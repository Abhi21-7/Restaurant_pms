import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import { errorHandler } from './middleware/errorHandler';
import { notFound } from './middleware/notFound';
import { initModels } from './models';
import { connectDatabase } from './repositories/database';
import { apiRouter } from './routes';
import { env } from './utils/env';

export const app = express();

app.disable('x-powered-by');
app.set('trust proxy', 1);

app.use(
  cors({
    origin: env.CORS_ORIGIN ? env.CORS_ORIGIN.split(',').map((origin) => origin.trim()) : true,
    credentials: true,
  }),
);
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

let modelsInitPromise: Promise<void> | null = null;

async function ensureInitialized(): Promise<void> {
  await connectDatabase();

  if (!modelsInitPromise) {
    modelsInitPromise = initModels().catch((error) => {
      modelsInitPromise = null;
      throw error;
    });
  }

  await modelsInitPromise;
}

app.use('/api', async (_req, _res, next) => {
  try {
    await ensureInitialized();
    next();
  } catch (error) {
    next(error);
  }
});

app.use('/api', apiRouter);

app.use(notFound);
app.use(errorHandler);

export default app;