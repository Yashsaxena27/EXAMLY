import 'dotenv/config';
import app from './app.js';
import { connectDB, disconnectDB } from './config/db.js';

const PORT = Number(process.env.PORT) || 5000;

function validateProductionConfig() {
  if (process.env.NODE_ENV !== 'production') return;

  if (!process.env.JWT_SECRET?.trim() || process.env.JWT_SECRET.trim().length < 32) {
    throw new Error(
      'JWT_SECRET (minimum 32 characters) is required in production'
    );
  }
  if (!process.env.MONGODB_URI?.trim()) {
    throw new Error('MONGODB_URI is required in production');
  }
}

async function startServer() {
  try {
    validateProductionConfig();
    await connectDB();

    const server = app.listen(PORT, () => {
      console.log(
        `[server] EXAMLY API running on port ${PORT} (${process.env.NODE_ENV || 'development'})`
      );
    });

    const shutdown = async (signal) => {
      console.log(`[server] Received ${signal}, shutting down gracefully...`);
      server.close(async () => {
        await disconnectDB();
        process.exit(0);
      });
      setTimeout(() => process.exit(1), 10000).unref();
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (error) {
    console.error('[server] Failed to start:', error.message);
    process.exit(1);
  }
}

startServer();
