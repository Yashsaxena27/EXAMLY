import 'dotenv/config';
import { pathToFileURL } from 'node:url';
import mongoose from 'mongoose';
import { configureMongoDns } from '../config/db.js';
import User from '../models/User.js';

export async function seedAdmin({ name, email, password }) {
  const normalizedEmail = email?.trim().toLowerCase();
  if (!normalizedEmail || !password) {
    throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD are required');
  }
  if (password.length < 8) {
    throw new Error('ADMIN_PASSWORD must be at least 8 characters long');
  }

  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    if (existing.role !== 'admin') {
      existing.role = 'admin';
      await existing.save();
      return { action: 'promoted', email: existing.email };
    }
    return { action: 'exists', email: existing.email };
  }

  const adminUser = await User.create({
    name: name?.trim() || 'EXAMLY Admin',
    email: normalizedEmail,
    password,
    role: 'admin',
  });

  return { action: 'created', email: adminUser.email };
}

async function runCli() {
  const uri = process.env.MONGODB_URI?.trim();
  const email = process.env.ADMIN_EMAIL?.trim();
  const password = process.env.ADMIN_PASSWORD;
  const name = process.env.ADMIN_NAME;

  if (!uri) {
    console.error('[seed:admin] MONGODB_URI is not configured in server/.env');
    process.exit(1);
  }
  if (!email || !password) {
    console.error(
      '[seed:admin] ADMIN_EMAIL and ADMIN_PASSWORD must be set in server/.env before running this script.'
    );
    process.exit(1);
  }

  try {
    configureMongoDns();
    await mongoose.connect(uri);
    const result = await seedAdmin({ name, email, password });
    console.log(`[seed:admin] Admin user (${result.email}): ${result.action}.`);
  } catch (error) {
    console.error('[seed:admin] Failed:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  runCli();
}
