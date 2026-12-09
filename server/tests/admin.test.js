import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import Question from '../src/models/Question.js';
import { SEED_QUESTIONS } from '../src/seeds/questionsData.js';
import { SCHOOL_SEED_QUESTIONS } from '../src/seeds/schoolQuestionsData.js';
import { validateSeedCatalog } from '../src/seeds/seedQuestions.js';
import { seedSchoolQuestions } from '../src/seeds/seedSchoolQuestions.js';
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

  it('seeds at least 60 validated questions idempotently without overwriting admin-created records', async () => {
    expect(SEED_QUESTIONS.length).toBeGreaterThanOrEqual(60);

    // Create a custom administrator question first
    const customQuestion = await Question.create({
      questionText: 'Custom admin question preserved during seed runs?',
      options: ['Option A', 'Option B', 'Option C', 'Option D'],
      correctOptionIndex: 0,
      explanation: 'Manually created questions must remain intact.',
      category: 'Backend fundamentals',
      difficulty: 'medium',
      isActive: true,
    });

    const firstRun = await seedQuestions();
    expect(firstRun.totalCatalog).toBeGreaterThanOrEqual(60);
    expect(firstRun.inserted).toBe(firstRun.totalCatalog);
    expect(firstRun.updated).toBe(0);
    expect(firstRun.unchanged).toBe(0);

    const secondRun = await seedQuestions();
    expect(secondRun.inserted).toBe(0);
    expect(secondRun.updated).toBe(0);
    expect(secondRun.unchanged).toBe(firstRun.totalCatalog);
    expect(secondRun.existing).toBe(firstRun.totalCatalog);

    const totalInDb = await Question.countDocuments();
    expect(totalInDb).toBe(firstRun.totalCatalog + 1);
    const preserved = await Question.findById(customQuestion._id);
    expect(preserved).not.toBeNull();
  });

  it('rejects malformed seed questions before database insertion', async () => {
    expect(() =>
      validateSeedCatalog([
        {
          seedKey: 'bad-01',
          questionText: 'Short',
          options: ['Same', 'Same', 'Other', 'Another'],
          correctOptionIndex: 0,
          explanation: 'Duplicate options',
          category: 'JavaScript',
          difficulty: 'easy',
        },
      ])
    ).toThrow(/distinct/i);

    expect(await Question.countDocuments()).toBe(0);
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

  it('seeds 20 active school-level MCQs idempotently with Class 10 and Class 12 categories', async () => {
    expect(SCHOOL_SEED_QUESTIONS).toHaveLength(20);

    const serialized = JSON.stringify(SCHOOL_SEED_QUESTIONS);
    expect(serialized).not.toMatch(/javascript|react|node\.js|express|mongodb/i);

    const firstRun = await seedSchoolQuestions();
    expect(firstRun.totalCatalog).toBe(20);
    expect(firstRun.inserted).toBe(20);

    const secondRun = await seedSchoolQuestions();
    expect(secondRun.inserted).toBe(0);
    expect(secondRun.unchanged).toBe(20);

    const activeCount = await Question.countDocuments({ isActive: true });
    expect(activeCount).toBe(20);
  });
});
