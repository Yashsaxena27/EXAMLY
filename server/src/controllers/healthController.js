import { getDatabaseStatus } from '../config/db.js';

export function getHealth(_req, res) {
  const database = getDatabaseStatus();
  const isProd = process.env.NODE_ENV === 'production';
  const isHealthy = !isProd || database === 'connected';

  res.status(isHealthy ? 200 : 503).json({
    status: isHealthy ? 'ok' : 'degraded',
    service: 'examly-api',
    environment: process.env.NODE_ENV || 'development',
    database,
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  });
}
