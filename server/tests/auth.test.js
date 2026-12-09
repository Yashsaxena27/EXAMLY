import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import User from '../src/models/User.js';
import {
  app,
  clearTestDatabase,
  createAdminAgent,
  registerStudentAgent,
  setupTestDatabase,
  teardownTestDatabase,
} from './helpers.js';

describe('Authentication & Authorization', () => {
  beforeAll(async () => {
    await setupTestDatabase();
  });

  beforeEach(async () => {
    await clearTestDatabase();
  });

  afterAll(async () => {
    await teardownTestDatabase();
  });

  it('registers a student, sets an HTTP-only cookie, hashes password, and forces role="student"', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Alice Student',
      email: 'ALICE@Example.com',
      password: 'StrongPassword123!',
      role: 'admin',
    });

    expect(res.status).toBe(201);
    expect(res.body.user).toBeDefined();
    expect(res.body.user.email).toBe('alice@example.com');
    expect(res.body.user.role).toBe('student');
    expect(res.body.user.password).toBeUndefined();

    const setCookie = res.headers['set-cookie'];
    expect(setCookie).toBeDefined();
    expect(setCookie.join(';')).toContain('examly_token=');
    expect(setCookie.join(';')).toContain('HttpOnly');

    const dbUserDefault = await User.findOne({ email: 'alice@example.com' });
    expect(dbUserDefault.password).toBeUndefined();

    const dbUserWithPassword = await User.findOne({
      email: 'alice@example.com',
    }).select('+password');
    expect(dbUserWithPassword.password).toBeDefined();
    expect(dbUserWithPassword.password).not.toBe('StrongPassword123!');
    expect(dbUserWithPassword.password.startsWith('$2')).toBe(true);
  });

  it('rejects duplicate email registration with 409', async () => {
    await registerStudentAgent({ email: 'dup@example.com' });

    const res = await request(app).post('/api/auth/register').send({
      name: 'Second User',
      email: 'DUP@example.com',
      password: 'AnotherPassword123!',
    });

    expect(res.status).toBe(409);
  });

  it('logs in with correct credentials and rejects incorrect password with generic error', async () => {
    await registerStudentAgent({
      email: 'login@example.com',
      password: 'CorrectPassword123!',
    });

    const badRes = await request(app).post('/api/auth/login').send({
      email: 'login@example.com',
      password: 'WrongPassword!',
    });
    expect(badRes.status).toBe(401);
    expect(badRes.body.message).toBe('Invalid email or password');

    const unknownRes = await request(app).post('/api/auth/login').send({
      email: 'missing@example.com',
      password: 'WrongPassword!',
    });
    expect(unknownRes.status).toBe(401);
    expect(unknownRes.body.message).toBe('Invalid email or password');

    const agent = request.agent(app);
    const okRes = await agent.post('/api/auth/login').send({
      email: 'login@example.com',
      password: 'CorrectPassword123!',
    });
    expect(okRes.status).toBe(200);
    expect(okRes.body.user.email).toBe('login@example.com');

    const meRes = await agent.get('/api/auth/me');
    expect(meRes.status).toBe(200);
    expect(meRes.body.user.email).toBe('login@example.com');

    await agent.post('/api/auth/logout');
    const afterLogoutMe = await agent.get('/api/auth/me');
    expect(afterLogoutMe.status).toBe(401);
  });

  it('blocks students from admin APIs while allowing seeded admins', async () => {
    const { agent: studentAgent } = await registerStudentAgent({
      email: 'regular@example.com',
    });

    const dashForbidden = await studentAgent.get('/api/admin/dashboard');
    expect(dashForbidden.status).toBe(403);

    const qForbidden = await studentAgent.get('/api/admin/questions');
    expect(qForbidden.status).toBe(403);

    const { agent: adminAgent } = await createAdminAgent();
    const dashOk = await adminAgent.get('/api/admin/dashboard');
    expect(dashOk.status).toBe(200);
    expect(dashOk.body.stats.totalStudents).toBe(1);
  });

  it('allows authenticated users to update profile name and change password securely', async () => {
    const { agent } = await registerStudentAgent({
      name: 'Original Name',
      email: 'settings@example.com',
      password: 'OldPassword123!',
    });

    const profileRes = await agent
      .patch('/api/auth/me')
      .send({ name: 'Updated Name', role: 'admin' });
    expect(profileRes.status).toBe(200);
    expect(profileRes.body.user.name).toBe('Updated Name');
    expect(profileRes.body.user.role).toBe('student');

    const badPassRes = await agent.patch('/api/auth/password').send({
      currentPassword: 'WrongPassword!',
      newPassword: 'NewPassword123!',
    });
    expect(badPassRes.status).toBe(401);

    const okPassRes = await agent.patch('/api/auth/password').send({
      currentPassword: 'OldPassword123!',
      newPassword: 'NewPassword123!',
    });
    expect(okPassRes.status).toBe(200);

    await agent.post('/api/auth/logout');
    const relogin = await request(app).post('/api/auth/login').send({
      email: 'settings@example.com',
      password: 'NewPassword123!',
    });
    expect(relogin.status).toBe(200);
  });
});
