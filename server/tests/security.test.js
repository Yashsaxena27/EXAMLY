import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import User from '../src/models/User.js';
import {
  app,
  clearTestDatabase,
  createAdminAgent,
  registerStudentAgent,
  seedQuestions,
  setupTestDatabase,
  teardownTestDatabase,
} from './helpers.js';

function extractCookieValue(setCookieHeaders = [], name) {
  for (const header of setCookieHeaders) {
    const [pair] = header.split(';');
    const [k, ...rest] = pair.split('=');
    if (k.trim() === name) {
      return rest.join('=').trim();
    }
  }
  return null;
}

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

  it('rejects tampered, expired, and alg:none JWT cookies', async () => {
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

    // Unsigned alg:none JWT crafted manually
    const headerB64 = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url');
    const payloadB64 = Buffer.from(JSON.stringify({ sub: userId })).toString('base64url');
    const noneToken = `${headerB64}.${payloadB64}.`;
    const noneRes = await request(app)
      .get('/api/auth/me')
      .set('Cookie', [`examly_token=${noneToken}`]);
    expect(noneRes.status).toBe(401);
  });

  it('blocks students from mutating or viewing admin endpoints (BFLA)', async () => {
    const { agent: studentAgent } = await registerStudentAgent();

    expect((await studentAgent.get('/api/admin/dashboard')).status).toBe(403);
    expect((await studentAgent.get('/api/admin/questions')).status).toBe(403);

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

  it('prevents BOLA/IDOR across students for attempts, answer updates, submissions, and results', async () => {
    const { agent: studentA } = await registerStudentAgent({
      email: 'bola.a@example.com',
    });
    const { agent: studentB } = await registerStudentAgent({
      email: 'bola.b@example.com',
    });

    const startA = await studentA.post('/api/exams/start');
    expect(startA.status).toBe(201);
    const attemptId = startA.body.attempt.id;
    const questionId = startA.body.attempt.questions[0].questionId;

    expect((await studentB.get(`/api/exams/${attemptId}`)).status).toBe(403);
    expect(
      (
        await studentB.patch(`/api/exams/${attemptId}/answers`).send({
          questionId,
          selectedOptionIndex: 1,
        })
      ).status
    ).toBe(403);
    expect((await studentB.post(`/api/exams/${attemptId}/submit`)).status).toBe(403);
    expect((await studentB.get(`/api/exams/${attemptId}/result`)).status).toBe(403);
  });

  it('prevents mass assignment and property-level tampering on registration and exam endpoints', async () => {
    const regRes = await request(app).post('/api/auth/register').send({
      name: 'Escalation Tester',
      email: 'escalate@example.com',
      password: 'Password123!',
      role: 'admin',
      isAdmin: true,
    });
    expect(regRes.status).toBe(201);
    expect(regRes.body.user.role).toBe('student');
    expect(regRes.body.user.password).toBeUndefined();

    const dbUser = await User.findOne({ email: 'escalate@example.com' });
    expect(dbUser.role).toBe('student');
  });

  it('rejects NoSQL operator payloads and malformed types via strict Zod validation', async () => {
    const loginInj = await request(app)
      .post('/api/auth/login')
      .send({
        email: { $ne: null },
        password: { $gt: '' },
      });
    expect(loginInj.status).toBe(400);

    const { agent: studentAgent } = await registerStudentAgent({
      email: 'nosql.student@example.com',
    });
    const startRes = await studentAgent.post('/api/exams/start');
    const attemptId = startRes.body.attempt.id;

    const answerInj = await studentAgent
      .patch(`/api/exams/${attemptId}/answers`)
      .send({
        questionId: { $ne: null },
        selectedOptionIndex: '0',
      });
    expect(answerInj.status).toBe(400);
  });

  it('ignores non-string NoSQL operator query parameters in admin question listing', async () => {
    const { agent: adminAgent } = await createAdminAgent();

    const res = await adminAgent.get('/api/admin/questions?category[$ne]=React');
    expect(res.status).toBe(200);
    expect(res.body.pagination.total).toBeGreaterThanOrEqual(60);
  });

  it('enforces CSRF protection against cross-origin, null-origin, form-encoded, and missing-token browser requests', async () => {
    const agent = request.agent(app);
    const regRes = await agent.post('/api/auth/register').send({
      name: 'CSRF User',
      email: 'csrf@example.com',
      password: 'Password123!',
    });
    expect(regRes.status).toBe(201);
    const csrfToken = extractCookieValue(regRes.headers['set-cookie'], 'examly_csrf');
    expect(csrfToken).toBeTruthy();

    // Cross-origin request blocked
    const evilOriginRes = await agent
      .post('/api/exams/start')
      .set('Origin', 'https://evil.example')
      .set('X-CSRF-Token', csrfToken);
    expect(evilOriginRes.status).toBe(403);

    // Null origin blocked
    const nullOriginRes = await agent
      .post('/api/exams/start')
      .set('Origin', 'null')
      .set('X-CSRF-Token', csrfToken);
    expect(nullOriginRes.status).toBe(403);

    // Sec-Fetch-Site: cross-site blocked
    const fetchSiteRes = await agent
      .post('/api/exams/start')
      .set('Sec-Fetch-Site', 'cross-site')
      .set('X-CSRF-Token', csrfToken);
    expect(fetchSiteRes.status).toBe(403);

    // Form-encoded simple CSRF payload blocked
    const formCsrfRes = await agent
      .post('/api/exams/start')
      .set('Content-Type', 'application/x-www-form-urlencoded')
      .send('foo=bar');
    expect(formCsrfRes.status).toBe(403);

    // Same-origin browser request without X-CSRF-Token blocked
    const missingTokenRes = await agent
      .post('/api/exams/start')
      .set('Origin', 'http://localhost:5173');
    expect(missingTokenRes.status).toBe(403);

    // Same-origin browser request with wrong X-CSRF-Token blocked
    const wrongTokenRes = await agent
      .post('/api/exams/start')
      .set('Origin', 'http://localhost:5173')
      .set('X-CSRF-Token', 'wrong-csrf-token');
    expect(wrongTokenRes.status).toBe(403);

    // Same-origin browser request with valid X-CSRF-Token succeeds
    const validRes = await agent
      .post('/api/exams/start')
      .set('Origin', 'http://localhost:5173')
      .set('X-CSRF-Token', csrfToken);
    expect(validRes.status).toBe(201);
  });

  it('restricts CORS headers to configured allowed origins only', async () => {
    const allowedRes = await request(app)
      .get('/api/health')
      .set('Origin', 'http://localhost:5173');
    expect(allowedRes.status).toBe(200);
    expect(allowedRes.headers['access-control-allow-origin']).toBe(
      'http://localhost:5173'
    );
    expect(allowedRes.headers['access-control-allow-credentials']).toBe('true');

    const disallowedRes = await request(app)
      .get('/api/health')
      .set('Origin', 'https://evil.example');
    expect(disallowedRes.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('enforces rate limiting on login attempts when active', async () => {
    const uniqueEmail = `ratelimit.${Date.now()}@example.com`;
    let lastStatus = 200;
    for (let i = 0; i < 16; i += 1) {
      const res = await request(app)
        .post('/api/auth/login')
        .set('x-test-rate-limit', 'true')
        .set('X-Forwarded-For', '203.0.113.55')
        .send({ email: uniqueEmail, password: 'WrongPassword1!' });
      lastStatus = res.status;
    }
    expect(lastStatus).toBe(429);
  });

  it('sets security headers and rejects oversized JSON bodies', async () => {
    const healthRes = await request(app).get('/api/health');
    expect(healthRes.headers['x-powered-by']).toBeUndefined();
    expect(healthRes.headers['x-content-type-options']).toBe('nosniff');
    expect(healthRes.headers['content-security-policy']).toBeDefined();

    const oversizedRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'a@b.com', password: 'x'.repeat(120 * 1024) });
    expect(oversizedRes.status).toBe(413);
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

  it('hides stack traces and internal error details when NODE_ENV is production', async () => {
    const prevNodeEnv = process.env.NODE_ENV;
    const prevJwtSecret = process.env.JWT_SECRET;
    try {
      process.env.NODE_ENV = 'production';
      delete process.env.JWT_SECRET;

      const res = await request(app).post('/api/auth/register').send({
        name: 'Prod Error Test',
        email: 'proderr@example.com',
        password: 'Password123!',
      });
      expect(res.status).toBe(500);
      expect(res.body.message).toBe('Internal server error');
      expect(res.body.stack).toBeUndefined();
    } finally {
      process.env.NODE_ENV = prevNodeEnv;
      process.env.JWT_SECRET = prevJwtSecret;
    }
  });
});
