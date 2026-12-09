import dns from 'node:dns';
import { isIP } from 'node:net';
import mongoose from 'mongoose';
import User from '../models/User.js';
import Question from '../models/Question.js';
import Attempt from '../models/Attempt.js';
import AuditLog from '../models/AuditLog.js';

const READY_STATES = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

let listenersAttached = false;
let appliedDnsConfig = null;

function isValidDnsServer(entry) {
  if (isIP(entry) !== 0) {
    return true;
  }

  const ipv6WithPort = entry.match(/^\[([^\]]+)\]:(\d+)$/);
  if (ipv6WithPort) {
    const port = Number(ipv6WithPort[2]);
    return isIP(ipv6WithPort[1]) === 6 && port >= 1 && port <= 65535;
  }

  const ipv4WithPort = entry.match(/^([^:]+):(\d+)$/);
  if (ipv4WithPort) {
    const port = Number(ipv4WithPort[2]);
    return isIP(ipv4WithPort[1]) === 4 && port >= 1 && port <= 65535;
  }

  return false;
}

export function parseDnsServers(rawValue = process.env.MONGODB_DNS_SERVERS) {
  if (typeof rawValue !== 'string' || !rawValue.trim()) {
    return [];
  }

  const entries = rawValue
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

  if (entries.length === 0) {
    return [];
  }

  const uniqueServers = [];
  const seen = new Set();

  for (const entry of entries) {
    if (!isValidDnsServer(entry)) {
      throw new Error(
        `Invalid DNS server "${entry}" in MONGODB_DNS_SERVERS. Expected comma-separated IPv4 or IPv6 addresses.`
      );
    }
    if (!seen.has(entry)) {
      seen.add(entry);
      uniqueServers.push(entry);
    }
  }

  return uniqueServers;
}

export function configureMongoDns() {
  const servers = parseDnsServers();
  if (servers.length === 0) {
    return [];
  }

  const configKey = servers.join(',');
  if (appliedDnsConfig === configKey) {
    return servers;
  }

  dns.setServers(servers);
  appliedDnsConfig = configKey;
  console.log(`[db] Configured custom DNS servers for MongoDB: ${servers.join(', ')}`);
  return servers;
}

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
    configureMongoDns();
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 10000,
    });
    await Promise.all([
      User.syncIndexes(),
      Question.syncIndexes(),
      Attempt.syncIndexes(),
      AuditLog.syncIndexes(),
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
