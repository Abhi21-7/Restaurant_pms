import mongoose from 'mongoose';
import { env } from '../utils/env';

let connectPromise: Promise<typeof mongoose> | null = null;

export async function connectDatabase(): Promise<void> {
  if (mongoose.connection.readyState === 1) {
    return;
  }

  if (!connectPromise) {
    mongoose.set('strictQuery', true);
    connectPromise = mongoose.connect(env.MONGODB_URI, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 10000,
    });
  }

  try {
    await connectPromise;
  } finally {
    connectPromise = null;
  }
}

export async function disconnectDatabase(): Promise<void> {
  connectPromise = null;
  await mongoose.disconnect();
}

export function getDatabaseState(): string {
  const states: Record<number, string> = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  return states[mongoose.connection.readyState] ?? 'unknown';
}