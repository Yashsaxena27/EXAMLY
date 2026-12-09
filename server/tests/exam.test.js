import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import mongoose from 'mongoose';
import Attempt from '../src/models/Attempt.js';
import Question from '../src/models/Question.js';
import {
  clearTestDatabase,
  createAdminAgent,
  registerStudentAgent,
  seedQuestions,
  setupTestDatabase,
  teardownTestDatabase,
} from './helpers.js';

function assertNoAnswerLeakage(payload) {
  const serialized = JSON.stringify(payload);
  expect(serialized).not.toContain('correctOptionIndex');
  expect(serialized).not.toContain('explanation');
}

describe('Examination Engine & Security', () => {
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

  it('starts an exam with 10 questions and isolates answer keys and explanations before submission', async () => {
    const { agent } = await registerStudentAgent();

    const startRes = await agent.post('/api/exams/start');
    expect(startRes.status).toBe(201);
    expect(startRes.body.resumed).toBe(false);
    expect(startRes.body.attempt.questions).toHaveLength(10);
    expect(startRes.body.attempt.serverTime).toBeDefined();

    const startedMs = new Date(startRes.body.attempt.startedAt).getTime();
    const expiresMs = new Date(startRes.body.attempt.expiresAt).getTime();
    expect(expiresMs - startedMs).toBe(10 * 60 * 1000);

    assertNoAnswerLeakage(startRes.body);

    const activeRes = await agent.get('/api/exams/active');
    expect(activeRes.status).toBe(200);
    expect(activeRes.body.activeAttempt.id).toBe(startRes.body.attempt.id);
    assertNoAnswerLeakage(activeRes.body);

    const getAttemptRes = await agent.get(
      `/api/exams/${startRes.body.attempt.id}`
    );
    expect(getAttemptRes.status).toBe(200);
    assertNoAnswerLeakage(getAttemptRes.body);

    const prematureResult = await agent.get(
      `/api/exams/${startRes.body.attempt.id}/result`
    );
    expect(prematureResult.status).toBe(403);
    assertNoAnswerLeakage(prematureResult.body);
  });

  it('resumes active attempt on refresh with unchanged expiresAt and enforces max 1 active attempt under concurrency', async () => {
    const { agent } = await registerStudentAgent();

    const concurrentStarts = await Promise.all([
      agent.post('/api/exams/start'),
      agent.post('/api/exams/start'),
      agent.post('/api/exams/start'),
    ]);

    const attemptIds = new Set(
      concurrentStarts.map((r) => r.body.attempt.id)
    );
    expect(attemptIds.size).toBe(1);

    const activeCount = await Attempt.countDocuments({ status: 'in_progress' });
    expect(activeCount).toBe(1);

    const firstAttempt = concurrentStarts[0].body.attempt;
    const firstQ = firstAttempt.questions[0];

    const saveRes = await agent
      .patch(`/api/exams/${firstAttempt.id}/answers`)
      .send({
        questionId: firstQ.questionId,
        selectedOptionIndex: 2,
      });
    expect(saveRes.status).toBe(200);
    assertNoAnswerLeakage(saveRes.body);

    const resumeRes = await agent.post('/api/exams/start');
    expect(resumeRes.status).toBe(200);
    expect(resumeRes.body.resumed).toBe(true);
    expect(resumeRes.body.attempt.id).toBe(firstAttempt.id);
    expect(resumeRes.body.attempt.expiresAt).toBe(firstAttempt.expiresAt);
    expect(resumeRes.body.attempt.questions[0].selectedOptionIndex).toBe(2);
  });

  it('rejects invalid question IDs, out-of-range options, and cross-user attempt access', async () => {
    const { agent: studentA } = await registerStudentAgent({
      email: 'studenta@example.com',
    });
    const { agent: studentB } = await registerStudentAgent({
      email: 'studentb@example.com',
    });

    const startRes = await studentA.post('/api/exams/start');
    const attemptId = startRes.body.attempt.id;
    const validQuestionId = startRes.body.attempt.questions[0].questionId;

    const badQuestionId = await studentA
      .patch(`/api/exams/${attemptId}/answers`)
      .send({
        questionId: new mongoose.Types.ObjectId().toString(),
        selectedOptionIndex: 1,
      });
    expect(badQuestionId.status).toBe(400);

    const badOptionHigh = await studentA
      .patch(`/api/exams/${attemptId}/answers`)
      .send({
        questionId: validQuestionId,
        selectedOptionIndex: 4,
      });
    expect(badOptionHigh.status).toBe(400);

    const badOptionNeg = await studentA
      .patch(`/api/exams/${attemptId}/answers`)
      .send({
        questionId: validQuestionId,
        selectedOptionIndex: -1,
      });
    expect(badOptionNeg.status).toBe(400);

    const otherRead = await studentB.get(`/api/exams/${attemptId}`);
    expect(otherRead.status).toBe(403);

    const otherSave = await studentB
      .patch(`/api/exams/${attemptId}/answers`)
      .send({
        questionId: validQuestionId,
        selectedOptionIndex: 1,
      });
    expect(otherSave.status).toBe(403);

    const otherSubmit = await studentB.post(`/api/exams/${attemptId}/submit`);
    expect(otherSubmit.status).toBe(403);
  });

  it('rejects answers after expiry and auto-finalizes expired attempts', async () => {
    const { agent } = await registerStudentAgent();
    const startRes = await agent.post('/api/exams/start');
    const attemptId = startRes.body.attempt.id;
    const q0 = startRes.body.attempt.questions[0];

    await Attempt.findByIdAndUpdate(attemptId, {
      $set: {
        startedAt: new Date(Date.now() - 12 * 60 * 1000),
        expiresAt: new Date(Date.now() - 2 * 60 * 1000),
      },
    });

    const lateAnswer = await agent
      .patch(`/api/exams/${attemptId}/answers`)
      .send({
        questionId: q0.questionId,
        selectedOptionIndex: 0,
      });
    expect(lateAnswer.status).toBe(409);

    const resultRes = await agent.get(`/api/exams/${attemptId}/result`);
    expect(resultRes.status).toBe(200);
    expect(resultRes.body.result.status).toBe('submitted');
    expect(resultRes.body.result.unansweredCount).toBe(10);
    expect(resultRes.body.result.score).toBe(0);
  });

  it('calculates scores server-side, prevents duplicate submission races, and preserves snapshots when question bank is edited', async () => {
    const { agent: adminAgent } = await createAdminAgent();
    const { agent: studentAgent } = await registerStudentAgent({
      email: 'scorer@example.com',
    });

    const startRes = await studentAgent.post('/api/exams/start');
    const attemptId = startRes.body.attempt.id;
    const questions = startRes.body.attempt.questions;

    const dbAttempt = await Attempt.findById(attemptId);
    const q0Snapshot = dbAttempt.questions[0];
    const q1Snapshot = dbAttempt.questions[1];

    // Edit and delete questions in the question bank while attempt is active
    const patchBankRes = await adminAgent
      .patch(`/api/admin/questions/${q0Snapshot.questionId}`)
      .send({
        questionText: 'COMPLETELY MODIFIED BANK QUESTION TEXT',
        correctOptionIndex: (q0Snapshot.correctOptionIndex + 1) % 4,
      });
    expect(patchBankRes.status).toBe(200);

    const deleteBankRes = await adminAgent.delete(
      `/api/admin/questions/${q1Snapshot.questionId}`
    );
    expect(deleteBankRes.status).toBe(200);

    // Answer Q0 using original snapshot's correct answer, Q1 using wrong answer, leave Q2..Q9 unanswered
    await studentAgent.patch(`/api/exams/${attemptId}/answers`).send({
      questionId: questions[0].questionId,
      selectedOptionIndex: q0Snapshot.correctOptionIndex,
    });

    const wrongOption = (q1Snapshot.correctOptionIndex + 1) % 4;
    await studentAgent.patch(`/api/exams/${attemptId}/answers`).send({
      questionId: questions[1].questionId,
      selectedOptionIndex: wrongOption,
    });

    // Concurrent duplicate submission attempts (including fake client score payload)
    const [sub1, sub2] = await Promise.all([
      studentAgent.post(`/api/exams/${attemptId}/submit`).send({ score: 10 }),
      studentAgent.post(`/api/exams/${attemptId}/submit`).send({ score: 10 }),
    ]);

    const statuses = [sub1.status, sub2.status].sort();
    expect(statuses).toEqual([200, 409]);

    const winner = sub1.status === 200 ? sub1.body.result : sub2.body.result;
    expect(winner.score).toBe(1);
    expect(winner.correctCount).toBe(1);
    expect(winner.wrongCount).toBe(1);
    expect(winner.unansweredCount).toBe(8);
    expect(winner.questions[0].questionText).toBe(q0Snapshot.questionText);
    expect(winner.questions[0].correctOptionIndex).toBe(
      q0Snapshot.correctOptionIndex
    );
    expect(winner.questions[0].explanation).toBe(q0Snapshot.explanation);

    // Repeated submission cannot recalculate or overwrite
    const sub3 = await studentAgent.post(`/api/exams/${attemptId}/submit`);
    expect(sub3.status).toBe(409);

    const historyRes = await studentAgent.get('/api/history');
    expect(historyRes.status).toBe(200);
    expect(historyRes.body.attempts).toHaveLength(1);
    expect(historyRes.body.stats.totalAttempts).toBe(1);
    expect(historyRes.body.stats.bestScore).toBe(1);

    const bankQuestion = await Question.findById(q0Snapshot.questionId);
    expect(bankQuestion.questionText).toBe(
      'COMPLETELY MODIFIED BANK QUESTION TEXT'
    );
  });

  it('selects 10 unique questions distributed across categories and difficulty levels', async () => {
    const { agent } = await registerStudentAgent({
      email: 'balanced.student@example.com',
    });

    const startRes = await agent.post('/api/exams/start');
    expect(startRes.status).toBe(201);
    const questions = startRes.body.attempt.questions;
    expect(questions).toHaveLength(10);

    const uniqueIds = new Set(questions.map((q) => q.questionId));
    expect(uniqueIds.size).toBe(10);

    const attemptDoc = await Attempt.findById(startRes.body.attempt.id).lean();
    const categories = new Set(attemptDoc.questions.map((q) => q.category));
    const difficulties = new Set(attemptDoc.questions.map((q) => q.difficulty));
    expect(categories.size).toBeGreaterThanOrEqual(6);
    expect(difficulties.size).toBeGreaterThanOrEqual(2);
  });
});
