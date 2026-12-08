import { getDatabaseStatus } from '../config/db.js';

export function getHealth(_req, res) {
  res.status(200).json({
    status: 'ok',
    service: 'examly-api',
    environment: process.env.NODE_ENV || 'development',
    database: getDatabaseStatus(),
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  });
}
