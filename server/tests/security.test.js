import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import {
  app,
  clearTestDatabase,
  createAdminAgent,
  registerStudentAgent,
  seedQuestions,
  setupTestDatabase,
  teardownTestDatabase,
} from './helpers.js';

describe('Security Hardening & Production Routing', () => {
  beforeAll(async () => {
    await setupTestDatabase();
  });

  beforeEach(async () => {
    await clearTestDatabase();
    await seedQuestions();
  });

  afterAll(async () => {
    await teardownTestDatabase();
  });

  it('rejects tampered and expired JWT cookies', async () => {
    const { res: regRes } = await registerStudentAgent();
    const userId = regRes.body.user.id;

    const tamperedToken = jwt.sign(
      { sub: userId },
      'wrong-secret-key-that-must-be-rejected',
      { expiresIn: '1h' }
    );
    const tamperedRes = await request(app)
      .get('/api/auth/me')
      .set('Cookie', [`examly_token=${tamperedToken}`]);
    expect(tamperedRes.status).toBe(401);

    const expiredToken = jwt.sign(
      { sub: userId },
      process.env.JWT_SECRET,
      { expiresIn: '-10s' }
    );
    const expiredRes = await request(app)
      .get('/api/auth/me')
      .set('Cookie', [`examly_token=${expiredToken}`]);
    expect(expiredRes.status).toBe(401);
  });

  it('blocks students from mutating admin question endpoints', async () => {
    const { agent: studentAgent } = await registerStudentAgent();

    const createRes = await studentAgent.post('/api/admin/questions').send({
      questionText: 'Unauthorized question attempt',
      options: ['A', 'B', 'C', 'D'],
      correctOptionIndex: 0,
      explanation: 'Should be blocked.',
      category: 'JavaScript',
      difficulty: 'easy',
    });
    expect(createRes.status).toBe(403);

    const patchRes = await studentAgent
      .patch('/api/admin/questions/507f1f77bcf86cd799439011')
      .send({ isActive: false });
    expect(patchRes.status).toBe(403);

    const deleteRes = await studentAgent.delete(
      '/api/admin/questions/507f1f77bcf86cd799439011'
    );
    expect(deleteRes.status).toBe(403);
  });

  it('ignores non-string NoSQL operator query parameters in admin question listing', async () => {
    const { agent: adminAgent } = await createAdminAgent();

    const res = await adminAgent.get('/api/admin/questions?category[$ne]=React');
    expect(res.status).toBe(200);
    expect(res.body.questions.length).toBeGreaterThanOrEqual(20);
  });

  it('returns JSON 404 for unknown /api routes', async () => {
    const res = await request(app).get('/api/nonexistent-endpoint');
    expect(res.status).toBe(404);
    expect(res.body.status).toBe('error');
    expect(res.headers['content-type']).toMatch(/application\/json/);
  });

  it('rejects malformed attempt ObjectIds cleanly with 400 and no answer leakage', async () => {
    const { agent } = await registerStudentAgent();
    const res = await agent.get('/api/exams/not-a-valid-id');
    expect(res.status).toBe(400);
    expect(JSON.stringify(res.body)).not.toContain('correctOptionIndex');
    expect(JSON.stringify(res.body)).not.toContain('explanation');
  });
});
