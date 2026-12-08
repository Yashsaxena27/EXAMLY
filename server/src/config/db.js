import mongoose from 'mongoose';
import User from '../models/User.js';
import Question from '../models/Question.js';
import Attempt from '../models/Attempt.js';

const READY_STATES = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

let listenersAttached = false;

function attachConnectionListeners() {
  if (listenersAttached) return;
  listenersAttached = true;

  mongoose.connection.on('error', (error) => {
    console.error(`[db] MongoDB connection error: ${error.message}`);
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('[db] MongoDB disconnected');
  });
}

export function getDatabaseStatus() {
  if (!process.env.MONGODB_URI?.trim()) {
    return 'unconfigured';
  }
  return READY_STATES[mongoose.connection.readyState] || 'unknown';
}

export async function connectDB() {
  const uri = process.env.MONGODB_URI?.trim();

  if (!uri) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('MONGODB_URI is required in production');
    }
    console.warn(
      '[db] MONGODB_URI is not configured. Running in development mode without a database connection.'
    );
    return { configured: false, connected: false };
  }

  attachConnectionListeners();

  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 10000,
    });
    await Promise.all([
      User.syncIndexes(),
      Question.syncIndexes(),
      Attempt.syncIndexes(),
    ]);
    console.log(`[db] MongoDB connected: ${conn.connection.host}`);
    return { configured: true, connected: true };
  } catch (error) {
    console.error(`[db] MongoDB connection failed: ${error.message}`);
    if (process.env.NODE_ENV === 'production') {
      throw error;
    }
    return { configured: true, connected: false };
  }
}

export async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
