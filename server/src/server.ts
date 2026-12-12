import { app } from './app';
import { initModels } from './models';
import { connectDatabase, disconnectDatabase } from './repositories/database';
import { env } from './utils/env';

async function start(): Promise<void> {
  await connectDatabase();
  await initModels();

  const server = app.listen(env.PORT, '0.0.0.0', () => {
    console.log(`API listening on http://localhost:${env.PORT}`);
  });

  const shutdown = (signal: string) => {
    console.log(`${signal} received, shutting down`);
    server.close(() => {
      void disconnectDatabase().finally(() => process.exit(0));
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

start().catch((error) => {
  console.error('Failed to start server', error);
  process.exit(1);
});
