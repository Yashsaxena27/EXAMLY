import mongoose from 'mongoose';

const READY_STATES = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

export function getDatabaseStatus() {
  if (!process.env.MONGODB_URI) {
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

  try {
    const conn = await mongoose.connect(uri);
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
