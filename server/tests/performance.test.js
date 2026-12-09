import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import Attempt from '../src/models/Attempt.js';
import Question from '../src/models/Question.js';
import {
  clearTestDatabase,
  registerStudentAgent,
  seedQuestions,
  setupTestDatabase,
  teardownTestDatabase,
} from './helpers.js';

describe('Concurrency & Reliability Invariants', () => {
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

  it('prevents multiple active attempts under 20 parallel exam starts for one student', async () => {
    const { agent, res: regRes } = await registerStudentAgent({
      email: 'concurrent.start@example.com',
    });
    const userId = regRes.body.user.id;

    const responses = await Promise.all(
      Array.from({ length: 20 }, () => agent.post('/api/exams/start'))
    );

    for (const res of responses) {
      expect([200, 201]).toContain(res.status);
    }

    const attemptIds = new Set(responses.map((r) => r.body.attempt.id));
    expect(attemptIds.size).toBe(1);

    const activeCount = await Attempt.countDocuments({
      userId,
      status: 'in_progress',
    });
    expect(activeCount).toBe(1);
  });

  it('preserves independent answers across 10 concurrent answer updates without lost writes', async () => {
    const { agent } = await registerStudentAgent({
      email: 'concurrent.answers@example.com',
    });

    const startRes = await agent.post('/api/exams/start');
    expect(startRes.status).toBe(201);
    const attemptId = startRes.body.attempt.id;
    const questions = startRes.body.attempt.questions;

    const dbQuestions = await Question.find({
      _id: { $in: questions.map((q) => q.questionId) },
    }).lean();
    const correctMap = new Map(
      dbQuestions.map((q) => [String(q._id), q.correctOptionIndex])
    );

    const saveResponses = await Promise.all(
      questions.map((q) =>
        agent.patch(`/api/exams/${attemptId}/answers`).send({
          questionId: q.questionId,
          selectedOptionIndex: correctMap.get(q.questionId),
        })
      )
    );

    for (const res of saveResponses) {
      expect(res.status).toBe(200);
    }

    const submitRes = await agent.post(`/api/exams/${attemptId}/submit`);
    expect(submitRes.status).toBe(200);
    expect(submitRes.body.result.score).toBe(10);
    expect(submitRes.body.result.correctCount).toBe(10);
    expect(submitRes.body.result.unansweredCount).toBe(0);
  });

  it('allows only one winner across 15 parallel submissions and prevents score corruption', async () => {
    const { agent } = await registerStudentAgent({
      email: 'concurrent.submit@example.com',
    });

    const startRes = await agent.post('/api/exams/start');
    const attemptId = startRes.body.attempt.id;
    const questions = startRes.body.attempt.questions;

    const dbQuestions = await Question.find({
      _id: { $in: questions.map((q) => q.questionId) },
    }).lean();
    const correctMap = new Map(
      dbQuestions.map((q) => [String(q._id), q.correctOptionIndex])
    );

    // Answer 6 correctly, leave 4 unanswered
    for (let i = 0; i < 6; i += 1) {
      const q = questions[i];
      await agent.patch(`/api/exams/${attemptId}/answers`).send({
        questionId: q.questionId,
        selectedOptionIndex: correctMap.get(q.questionId),
      });
    }

    const submissions = await Promise.all(
      Array.from({ length: 15 }, () =>
        agent.post(`/api/exams/${attemptId}/submit`).send({ score: 10 })
      )
    );

    const winners = submissions.filter((r) => r.status === 200);
    const conflicts = submissions.filter((r) => r.status === 409);

    expect(winners).toHaveLength(1);
    expect(conflicts).toHaveLength(14);
    expect(winners[0].body.result.score).toBe(6);
    expect(winners[0].body.result.correctCount).toBe(6);
    expect(winners[0].body.result.unansweredCount).toBe(4);
  });
});
