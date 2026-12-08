import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  clearTestDatabase,
  createAdminAgent,
  registerStudentAgent,
  seedQuestions,
  setupTestDatabase,
  teardownTestDatabase,
} from './helpers.js';

describe('Admin APIs & Seeding', () => {
  beforeAll(async () => {
    await setupTestDatabase();
  });

  beforeEach(async () => {
    await clearTestDatabase();
  });

  afterAll(async () => {
    await teardownTestDatabase();
  });

  it('seeds at least 20 questions idempotently', async () => {
    const firstRun = await seedQuestions();
    expect(firstRun.totalCatalog).toBeGreaterThanOrEqual(20);
    expect(firstRun.inserted).toBe(firstRun.totalCatalog);

    const secondRun = await seedQuestions();
    expect(secondRun.inserted).toBe(0);
    expect(secondRun.existing).toBe(firstRun.totalCatalog);
  });

  it('allows admins to create, list, update, and delete questions and computes real dashboard stats', async () => {
    await seedQuestions();
    const { agent: adminAgent } = await createAdminAgent();
    const { agent: studentAgent } = await registerStudentAgent();

    const listRes = await adminAgent.get('/api/admin/questions');
    expect(listRes.status).toBe(200);
    expect(listRes.body.pagination.total).toBeGreaterThanOrEqual(20);

    const createRes = await adminAgent.post('/api/admin/questions').send({
      questionText: 'Which HTTP status code represents Created?',
      options: ['200', '201', '204', '400'],
      correctOptionIndex: 1,
      explanation: '201 Created indicates a new resource was created.',
      category: 'REST APIs',
      difficulty: 'easy',
      isActive: true,
    });
    expect(createRes.status).toBe(201);
    const createdId = createRes.body.question.id;

    const patchRes = await adminAgent
      .patch(`/api/admin/questions/${createdId}`)
      .send({ isActive: false, difficulty: 'medium' });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.question.isActive).toBe(false);
    expect(patchRes.body.question.difficulty).toBe('medium');

    // Complete one student attempt to verify dashboard stats aggregate real DB data
    const startRes = await studentAgent.post('/api/exams/start');
    await studentAgent.post(`/api/exams/${startRes.body.attempt.id}/submit`);

    const dashRes = await adminAgent.get('/api/admin/dashboard');
    expect(dashRes.status).toBe(200);
    expect(dashRes.body.stats.totalStudents).toBe(1);
    expect(dashRes.body.stats.totalSubmittedAttempts).toBe(1);
    expect(dashRes.body.recentAttempts).toHaveLength(1);

    const deleteRes = await adminAgent.delete(
      `/api/admin/questions/${createdId}`
    );
    expect(deleteRes.status).toBe(200);
  });
});
