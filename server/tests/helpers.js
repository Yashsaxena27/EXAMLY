import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import app from '../src/app.js';
import User from '../src/models/User.js';
import Question from '../src/models/Question.js';
import Attempt from '../src/models/Attempt.js';
import AuditLog from '../src/models/AuditLog.js';
import { seedQuestions } from '../src/seeds/seedQuestions.js';
import { seedAdmin } from '../src/seeds/seedAdmin.js';

let mongoServer;

export async function setupTestDatabase() {
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = 'test-only-jwt-secret-key-at-least-32-chars-long';
  process.env.JWT_EXPIRES_IN = '1d';

  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
  await Promise.all([
    User.syncIndexes(),
    Question.syncIndexes(),
    Attempt.syncIndexes(),
    AuditLog.syncIndexes(),
  ]);
}

export async function clearTestDatabase() {
  await Promise.all([
    Attempt.deleteMany({}),
    Question.deleteMany({}),
    User.deleteMany({}),
    AuditLog.collection.deleteMany({}),
  ]);
}

export async function teardownTestDatabase() {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
}

export async function registerStudentAgent({
  name = 'Test Student',
  email = 'student@example.com',
  password = 'Password123!',
} = {}) {
  const agent = request.agent(app);
  const res = await agent.post('/api/auth/register').send({
    name,
    email,
    password,
  });
  return { agent, res };
}

export async function createAdminAgent({
  name = 'Test Admin',
  email = 'admin@example.com',
  password = 'AdminPassword123!',
} = {}) {
  await seedAdmin({ name, email, password });
  const agent = request.agent(app);
  const res = await agent.post('/api/auth/login').send({
    email,
    password,
  });
  return { agent, res };
}

export { app, seedQuestions };
