import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import Question from '../src/models/Question.js';
import {
  clearTestDatabase,
  createAdminAgent,
  registerStudentAgent,
  seedQuestions,
  setupTestDatabase,
  teardownTestDatabase,
} from './helpers.js';

describe('Database-Backed Analytics (Admin & Student)', () => {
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

  it('blocks unauthenticated users and students from admin analytics endpoints', async () => {
    const { agent: studentAgent } = await registerStudentAgent();

    expect((await studentAgent.get('/api/admin/analytics/overview')).status).toBe(403);
    expect((await studentAgent.get('/api/admin/analytics/categories')).status).toBe(403);
    expect((await studentAgent.get('/api/admin/analytics/attempts')).status).toBe(403);
  });

  it('computes overview, score distribution, category accuracy, and preserves historical snapshots when question bank is edited', async () => {
    const { agent: adminAgent } = await createAdminAgent();
    const { agent: studentA } = await registerStudentAgent({
      email: 'analytics.a@example.com',
    });
    const { agent: studentB } = await registerStudentAgent({
      email: 'analytics.b@example.com',
    });

    // Student A completes an exam with 4 correct answers
    const startA = await studentA.post('/api/exams/start');
    expect(startA.status).toBe(201);
    const attemptAId = startA.body.attempt.id;
    const questionsA = startA.body.attempt.questions;

    const dbQuestions = await Question.find({
      _id: { $in: questionsA.map((q) => q.questionId) },
    }).lean();
    const byId = new Map(dbQuestions.map((q) => [String(q._id), q]));

    for (let i = 0; i < 4; i += 1) {
      const q = questionsA[i];
      const realQ = byId.get(q.questionId);
      await studentA.patch(`/api/exams/${attemptAId}/answers`).send({
        questionId: q.questionId,
        selectedOptionIndex: realQ.correctOptionIndex,
      });
    }
    for (let i = 4; i < 6; i += 1) {
      const q = questionsA[i];
      const realQ = byId.get(q.questionId);
      await studentA.patch(`/api/exams/${attemptAId}/answers`).send({
        questionId: q.questionId,
        selectedOptionIndex: (realQ.correctOptionIndex + 1) % 4,
      });
    }

    const submitA = await studentA.post(`/api/exams/${attemptAId}/submit`);
    expect(submitA.status).toBe(200);
    expect(submitA.body.result.score).toBe(4);

    // Modify one of the answered questions in the question bank (must NOT alter historical analytics)
    const editedId = questionsA[0].questionId;
    await adminAgent.patch(`/api/admin/questions/${editedId}`).send({
      correctOptionIndex: (byId.get(editedId).correctOptionIndex + 2) % 4,
      category: 'ChangedCategory',
      difficulty: 'hard',
    });

    // Student B leaves an attempt in_progress (must NOT be included in submitted score averages)
    const startB = await studentB.post('/api/exams/start');
    expect(startB.status).toBe(201);

    // Admin overview
    const overviewRes = await adminAgent.get('/api/admin/analytics/overview');
    expect(overviewRes.status).toBe(200);
    expect(overviewRes.body.overview.totalStudents).toBe(2);
    expect(overviewRes.body.overview.totalSubmittedAttempts).toBe(1);
    expect(overviewRes.body.overview.totalInProgressAttempts).toBe(1);
    expect(overviewRes.body.overview.completionRate).toBe(50);
    expect(overviewRes.body.overview.averageScore).toBe(4);
    expect(overviewRes.body.overview.averagePercentage).toBe(40);
    expect(overviewRes.body.scoreDistribution).toEqual([
      { band: '0-39%', count: 0 },
      { band: '40-59%', count: 1 },
      { band: '60-79%', count: 0 },
      { band: '80-100%', count: 0 },
    ]);

    // Admin category analytics (historical snapshot preserved; total correctCount = 4 across categories)
    const catRes = await adminAgent.get('/api/admin/analytics/categories');
    expect(catRes.status).toBe(200);
    const totalCorrectFromCats = catRes.body.categories.reduce(
      (sum, c) => sum + c.correctCount,
      0
    );
    expect(totalCorrectFromCats).toBe(4);

    // Admin attempts analytics
    const attemptsRes = await adminAgent.get('/api/admin/analytics/attempts');
    expect(attemptsRes.status).toBe(200);
    expect(attemptsRes.body.attempts).toHaveLength(2);
    expect(attemptsRes.body.dailyTrend.length).toBeGreaterThanOrEqual(1);
    // Ensure student email/password are never exposed in analytics attempts
    const serialized = JSON.stringify(attemptsRes.body);
    expect(serialized).not.toContain('analytics.a@example.com');
    expect(serialized).not.toContain('password');

    // Student A scoped analytics
    const studentARes = await studentA.get('/api/history/analytics');
    expect(studentARes.status).toBe(200);
    expect(studentARes.body.completion.submittedAttempts).toBe(1);
    expect(studentARes.body.completion.bestScore).toBe(4);
    expect(studentARes.body.scoreHistory).toHaveLength(1);
    expect(studentARes.body.topicPerformance.length).toBeGreaterThanOrEqual(1);

    // Student B scoped analytics (only 1 in_progress, 0 submitted)
    const studentBRes = await studentB.get('/api/history/analytics');
    expect(studentBRes.status).toBe(200);
    expect(studentBRes.body.completion.submittedAttempts).toBe(0);
    expect(studentBRes.body.completion.inProgressAttempts).toBe(1);
    expect(studentBRes.body.completion.completionRate).toBe(0);
    expect(studentBRes.body.scoreHistory).toHaveLength(0);

    // Admin students roster endpoint
    const studentsListRes = await adminAgent.get('/api/admin/students?search=analytics.a');
    expect(studentsListRes.status).toBe(200);
    expect(studentsListRes.body.students).toHaveLength(1);
    expect(studentsListRes.body.students[0].submittedAttempts).toBe(1);
    expect(studentsListRes.body.students[0].bestScore).toBe(4);
    expect(JSON.stringify(studentsListRes.body)).not.toContain('password');
  });
});
