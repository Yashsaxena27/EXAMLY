import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import Attempt from '../src/models/Attempt.js';
import AuditLog from '../src/models/AuditLog.js';
import { recordAuditEvent } from '../src/services/auditService.js';
import {
  app,
  clearTestDatabase,
  createAdminAgent,
  registerStudentAgent,
  seedQuestions,
  setupTestDatabase,
  teardownTestDatabase,
} from './helpers.js';

describe('Audit Logging & Request Correlation', () => {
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

  it('records auth, admin CRUD, exam lifecycle, auto-submit, access denied, and validation failure events', async () => {
    const { agent: adminAgent } = await createAdminAgent();
    const { agent: studentAgent } = await registerStudentAgent({
      email: 'audit.student@example.com',
      password: 'Password123!',
    });

    // LOGIN_FAILURE
    const badLogin = await request(app).post('/api/auth/login').send({
      email: 'audit.student@example.com',
      password: 'WrongPassword!',
    });
    expect(badLogin.status).toBe(401);

    // LOGOUT & LOGIN_SUCCESS
    await studentAgent.post('/api/auth/logout');
    await studentAgent.post('/api/auth/login').send({
      email: 'audit.student@example.com',
      password: 'Password123!',
    });

    // SECURITY_VALIDATION_FAILURE
    const invalidLogin = await request(app).post('/api/auth/login').send({
      email: 'not-an-email',
      password: '',
    });
    expect(invalidLogin.status).toBe(400);
    expect(invalidLogin.body.requestId).toBeTruthy();

    // ACCESS_DENIED (student hitting admin endpoint)
    const deniedRes = await studentAgent.get('/api/admin/audit-logs');
    expect(deniedRes.status).toBe(403);
    expect(deniedRes.headers['x-request-id']).toBeTruthy();

    // ADMIN_QUESTION_CREATED, UPDATED, DELETED
    const createdQ = await adminAgent.post('/api/admin/questions').send({
      questionText: 'Audit log verification question?',
      options: ['Alpha', 'Beta', 'Gamma', 'Delta'],
      correctOptionIndex: 1,
      explanation: 'Used to verify admin question audit events.',
      category: 'Backend fundamentals',
      difficulty: 'easy',
    });
    expect(createdQ.status).toBe(201);
    const qId = createdQ.body.question.id;

    await adminAgent
      .patch(`/api/admin/questions/${qId}`)
      .send({ difficulty: 'medium' });
    await adminAgent.delete(`/api/admin/questions/${qId}`);

    // EXAM_STARTED & EXAM_SUBMITTED
    const start1 = await studentAgent.post('/api/exams/start');
    expect(start1.status).toBe(201);
    await studentAgent.post(`/api/exams/${start1.body.attempt.id}/submit`);

    // EXAM_AUTO_SUBMITTED
    const start2 = await studentAgent.post('/api/exams/start');
    expect(start2.status).toBe(201);
    await Attempt.updateOne(
      { _id: start2.body.attempt.id },
      { $set: { expiresAt: new Date(Date.now() - 5000) } }
    );
    await studentAgent.get('/api/exams/active');

    // Query all audit logs via admin endpoint
    const logsRes = await adminAgent.get('/api/admin/audit-logs?limit=100');
    expect(logsRes.status).toBe(200);
    const eventTypes = new Set(logsRes.body.logs.map((l) => l.eventType));

    for (const expectedType of [
      'USER_REGISTERED',
      'LOGIN_SUCCESS',
      'LOGIN_FAILURE',
      'LOGOUT',
      'ADMIN_QUESTION_CREATED',
      'ADMIN_QUESTION_UPDATED',
      'ADMIN_QUESTION_DELETED',
      'EXAM_STARTED',
      'EXAM_SUBMITTED',
      'EXAM_AUTO_SUBMITTED',
      'ACCESS_DENIED',
      'SECURITY_VALIDATION_FAILURE',
    ]) {
      expect(eventTypes.has(expectedType)).toBe(true);
    }

    // Ensure no sensitive secrets appear in stored logs
    const serializedLogs = JSON.stringify(logsRes.body.logs);
    expect(serializedLogs).not.toContain('Password123!');
    expect(serializedLogs).not.toContain('WrongPassword!');
    expect(serializedLogs).not.toContain('correctOptionIndex');

    // Filter by eventType, action, and date range
    const filteredRes = await adminAgent.get(
      `/api/admin/audit-logs?eventType=ADMIN_QUESTION_CREATED&action=question.create&from=${encodeURIComponent(
        new Date(Date.now() - 60000).toISOString()
      )}`
    );
    expect(filteredRes.status).toBe(200);
    expect(filteredRes.body.logs.length).toBeGreaterThanOrEqual(1);
    expect(
      filteredRes.body.logs.every(
        (log) => log.eventType === 'ADMIN_QUESTION_CREATED'
      )
    ).toBe(true);
  });

  it('enforces append-only immutability on AuditLog and safe X-Request-ID correlation', async () => {
    const validCorrelationId = 'req_corr_12345678';
    const healthOk = await request(app)
      .get('/api/health')
      .set('X-Request-ID', validCorrelationId);
    expect(healthOk.headers['x-request-id']).toBe(validCorrelationId);

    const unsafeCorrelation = await request(app)
      .get('/api/health')
      .set('X-Request-ID', 'bad header <script>!!');
    expect(unsafeCorrelation.headers['x-request-id']).toBeTruthy();
    expect(unsafeCorrelation.headers['x-request-id']).not.toBe(
      'bad header <script>!!'
    );

    await recordAuditEvent({
      eventType: 'LOGIN_FAILURE',
      action: 'auth.login',
      resourceType: 'auth_session',
      outcome: 'failure',
      requestId: validCorrelationId,
      metadata: { password: 'secret-must-be-stripped', reason: 'bad_pass' },
    });

    const saved = await AuditLog.findOne({ requestId: validCorrelationId }).lean();
    expect(saved.metadata.password).toBeUndefined();
    expect(saved.metadata.reason).toBe('bad_pass');

    await expect(
      AuditLog.updateOne({ _id: saved._id }, { $set: { outcome: 'success' } })
    ).rejects.toThrow(/append-only/i);
    await expect(AuditLog.deleteMany({})).rejects.toThrow(/append-only/i);
  });

  it('fails open with structured logging when audit persistence throws', async () => {
    const spy = vi.spyOn(AuditLog, 'create').mockRejectedValueOnce(new Error('DB write outage'));
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    try {
      const result = await recordAuditEvent({
        eventType: 'EXAM_STARTED',
        action: 'exam.start',
        resourceType: 'exam_attempt',
        outcome: 'success',
        requestId: 'req-fail-open-1234',
      });
      expect(result.persisted).toBe(false);
      expect(errSpy).toHaveBeenCalled();
    } finally {
      spy.mockRestore();
      errSpy.mockRestore();
    }
  });
});
