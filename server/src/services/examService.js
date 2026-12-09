import crypto from 'node:crypto';
import mongoose from 'mongoose';
import Attempt from '../models/Attempt.js';
import Question from '../models/Question.js';
import { AppError } from '../middleware/errorHandler.js';
import { recordAuditEvent } from './auditService.js';

export const EXAM_QUESTION_COUNT = 10;
export const EXAM_DURATION_MS = 10 * 60 * 1000;

function shuffleArray(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = crypto.randomInt(0, i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function selectBalancedQuestions(activeQuestions, count = EXAM_QUESTION_COUNT) {
  const shuffled = shuffleArray(activeQuestions);
  const byCategory = new Map();

  for (const q of shuffled) {
    const cat = q.category || 'General';
    if (!byCategory.has(cat)) {
      byCategory.set(cat, []);
    }
    byCategory.get(cat).push(q);
  }

  const selected = [];
  const selectedIds = new Set();
  const categories = shuffleArray([...byCategory.keys()]);

  // First pass: pick one question per category to ensure topic diversity.
  for (const cat of categories) {
    if (selected.length >= count) break;
    const candidate = byCategory.get(cat)?.shift();
    if (candidate) {
      const id = String(candidate._id);
      if (!selectedIds.has(id)) {
        selected.push(candidate);
        selectedIds.add(id);
      }
    }
  }

  // Second pass: ensure difficulty diversity where available, then fill remaining slots.
  const remaining = shuffled.filter((q) => !selectedIds.has(String(q._id)));
  const presentDifficulties = new Set(selected.map((q) => q.difficulty || 'medium'));
  for (const targetDiff of ['easy', 'medium', 'hard']) {
    if (selected.length >= count) break;
    if (!presentDifficulties.has(targetDiff)) {
      const idx = remaining.findIndex((q) => q.difficulty === targetDiff);
      if (idx !== -1) {
        const [picked] = remaining.splice(idx, 1);
        selected.push(picked);
        selectedIds.add(String(picked._id));
        presentDifficulties.add(targetDiff);
      }
    }
  }

  for (const q of remaining) {
    if (selected.length >= count) break;
    selected.push(q);
    selectedIds.add(String(q._id));
  }

  return shuffleArray(selected);
}

export function isAttemptExpired(attempt, now = new Date()) {
  return now.getTime() >= new Date(attempt.expiresAt).getTime();
}

function computeAttemptMetrics(attempt, submittedAt) {
  let correctCount = 0;
  let wrongCount = 0;
  let unansweredCount = 0;

  for (const q of attempt.questions) {
    if (q.selectedOptionIndex === null || q.selectedOptionIndex === undefined) {
      unansweredCount += 1;
    } else if (q.selectedOptionIndex === q.correctOptionIndex) {
      correctCount += 1;
    } else {
      wrongCount += 1;
    }
  }

  const maxDurationSeconds = Math.max(
    0,
    Math.round(
      (new Date(attempt.expiresAt).getTime() -
        new Date(attempt.startedAt).getTime()) /
        1000
    )
  );
  const elapsedSeconds = Math.round(
    (submittedAt.getTime() - new Date(attempt.startedAt).getTime()) / 1000
  );
  const timeTakenSeconds = Math.max(
    0,
    Math.min(elapsedSeconds, maxDurationSeconds)
  );

  return {
    score: correctCount,
    correctCount,
    wrongCount,
    unansweredCount,
    timeTakenSeconds,
  };
}

async function denyAttemptAccess(userId, attemptId, action, message, requestId) {
  await recordAuditEvent({
    actorId: userId,
    eventType: 'ACCESS_DENIED',
    action,
    resourceType: 'exam_attempt',
    resourceId: String(attemptId),
    outcome: 'denied',
    requestId,
    metadata: { reason: 'ownership_mismatch' },
  });
  throw new AppError(message, 403);
}

export async function finalizeAttemptAtomic(
  attemptId,
  userId,
  { isAutoExpiry = false, requestId = 'system' } = {}
) {
  const MAX_CAS_ATTEMPTS = 5;

  for (let i = 0; i < MAX_CAS_ATTEMPTS; i += 1) {
    const attempt = await Attempt.findById(attemptId);
    if (!attempt) {
      throw new AppError('Examination attempt not found', 404);
    }
    if (String(attempt.userId) !== String(userId)) {
      await denyAttemptAccess(
        userId,
        attempt._id,
        'exam.submit_denied',
        'You are not authorized to access this examination attempt',
        requestId
      );
    }

    if (attempt.status === 'submitted') {
      if (isAutoExpiry) {
        return { attempt, alreadySubmitted: true };
      }
      throw new AppError('Examination has already been submitted', 409);
    }

    const now = new Date();
    const expiresAtDate = new Date(attempt.expiresAt);
    const effectiveSubmittedAt = now > expiresAtDate ? expiresAtDate : now;
    const metrics = computeAttemptMetrics(attempt, effectiveSubmittedAt);

    const updated = await Attempt.findOneAndUpdate(
      {
        _id: attempt._id,
        userId,
        status: 'in_progress',
        __v: attempt.__v,
      },
      {
        $set: {
          status: 'submitted',
          submittedAt: effectiveSubmittedAt,
          ...metrics,
        },
        $inc: { __v: 1 },
      },
      { returnDocument: 'after' }
    );

    if (updated) {
      await recordAuditEvent({
        actorId: userId,
        eventType: isAutoExpiry ? 'EXAM_AUTO_SUBMITTED' : 'EXAM_SUBMITTED',
        action: isAutoExpiry ? 'exam.auto_submit' : 'exam.submit',
        resourceType: 'exam_attempt',
        resourceId: String(updated._id),
        outcome: 'success',
        requestId,
        metadata: {
          score: updated.score,
          totalQuestions: updated.questions.length,
          timeTakenSeconds: updated.timeTakenSeconds,
        },
      });
      return { attempt: updated, alreadySubmitted: false };
    }
  }

  throw new AppError(
    'Concurrent update conflict while finalizing examination. Please retry.',
    409
  );
}

async function expireActiveAttemptIfNeeded(attempt, userId, requestId = 'system') {
  if (!attempt) return null;
  if (attempt.status === 'in_progress' && isAttemptExpired(attempt)) {
    const { attempt: finalized } = await finalizeAttemptAtomic(
      attempt._id,
      userId,
      { isAutoExpiry: true, requestId }
    );
    return { expired: true, attempt: finalized };
  }
  return { expired: false, attempt };
}

export async function startOrResumeExam(userId, { requestId = 'system' } = {}) {
  const existing = await Attempt.findOne({ userId, status: 'in_progress' });
  if (existing) {
    const checked = await expireActiveAttemptIfNeeded(existing, userId, requestId);
    if (!checked.expired) {
      return { resumed: true, attempt: checked.attempt };
    }
  }

  const activeQuestions = await Question.find({ isActive: true })
    .select('_id questionText options correctOptionIndex explanation category difficulty')
    .lean();

  if (activeQuestions.length < EXAM_QUESTION_COUNT) {
    throw new AppError(
      `At least ${EXAM_QUESTION_COUNT} active questions are required to start an examination`,
      400
    );
  }

  const sampledQuestions = selectBalancedQuestions(
    activeQuestions,
    EXAM_QUESTION_COUNT
  );

  const snapshots = sampledQuestions.map((q) => ({
    questionId: q._id,
    questionText: q.questionText,
    options: [...q.options],
    correctOptionIndex: q.correctOptionIndex,
    explanation: q.explanation,
    category: q.category || 'General',
    difficulty: q.difficulty || 'medium',
    selectedOptionIndex: null,
  }));

  const startedAt = new Date();
  const expiresAt = new Date(startedAt.getTime() + EXAM_DURATION_MS);

  try {
    const attempt = await Attempt.create({
      userId,
      status: 'in_progress',
      questions: snapshots,
      startedAt,
      expiresAt,
    });
    await recordAuditEvent({
      actorId: userId,
      eventType: 'EXAM_STARTED',
      action: 'exam.start',
      resourceType: 'exam_attempt',
      resourceId: String(attempt._id),
      outcome: 'success',
      requestId,
      metadata: {
        questionCount: snapshots.length,
      },
    });
    return { resumed: false, attempt };
  } catch (error) {
    if (error.code === 11000) {
      const concurrent = await Attempt.findOne({
        userId,
        status: 'in_progress',
      });
      if (concurrent) {
        return { resumed: true, attempt: concurrent };
      }
    }
    throw error;
  }
}

export async function getActiveExam(userId, { requestId = 'system' } = {}) {
  const existing = await Attempt.findOne({ userId, status: 'in_progress' });
  if (!existing) {
    return { activeAttempt: null, autoSubmittedAttemptId: null };
  }

  const checked = await expireActiveAttemptIfNeeded(existing, userId, requestId);
  if (checked.expired) {
    return {
      activeAttempt: null,
      autoSubmittedAttemptId: String(checked.attempt._id),
    };
  }

  return { activeAttempt: checked.attempt, autoSubmittedAttemptId: null };
}

export async function getAttemptById(
  attemptId,
  userId,
  { requestId = 'system' } = {}
) {
  const attempt = await Attempt.findById(attemptId);
  if (!attempt) {
    throw new AppError('Examination attempt not found', 404);
  }
  if (String(attempt.userId) !== String(userId)) {
    await denyAttemptAccess(
      userId,
      attempt._id,
      'exam.attempt_read_denied',
      'You are not authorized to access this examination attempt',
      requestId
    );
  }

  const checked = await expireActiveAttemptIfNeeded(attempt, userId, requestId);
  return checked.attempt;
}

export async function saveAnswerAtomic(
  attemptId,
  userId,
  { questionId, selectedOptionIndex },
  { requestId = 'system' } = {}
) {
  const attempt = await Attempt.findById(attemptId);
  if (!attempt) {
    throw new AppError('Examination attempt not found', 404);
  }
  if (String(attempt.userId) !== String(userId)) {
    await denyAttemptAccess(
      userId,
      attempt._id,
      'exam.answer_update_denied',
      'You are not authorized to modify this examination attempt',
      requestId
    );
  }
  if (attempt.status !== 'in_progress') {
    throw new AppError('Examination has already been submitted', 409);
  }

  const now = new Date();
  if (isAttemptExpired(attempt, now)) {
    await finalizeAttemptAtomic(attempt._id, userId, {
      isAutoExpiry: true,
      requestId,
    });
    throw new AppError(
      'Examination time has expired and the attempt was automatically submitted',
      409
    );
  }

  const hasQuestion = attempt.questions.some(
    (q) => String(q.questionId) === String(questionId)
  );
  if (!hasQuestion) {
    throw new AppError(
      'Question does not belong to this examination attempt',
      400
    );
  }

  const updated = await Attempt.findOneAndUpdate(
    {
      _id: attempt._id,
      userId,
      status: 'in_progress',
      expiresAt: { $gt: now },
      'questions.questionId': new mongoose.Types.ObjectId(questionId),
    },
    {
      $set: { 'questions.$.selectedOptionIndex': selectedOptionIndex },
      $inc: { __v: 1 },
    },
    { returnDocument: 'after' }
  );

  if (!updated) {
    const latest = await Attempt.findById(attempt._id);
    if (latest && latest.status === 'in_progress' && isAttemptExpired(latest)) {
      await finalizeAttemptAtomic(latest._id, userId, {
        isAutoExpiry: true,
        requestId,
      });
    }
    throw new AppError(
      'Unable to save answer because the examination is no longer active',
      409
    );
  }

  return {
    attemptId: String(updated._id),
    questionId: String(questionId),
    selectedOptionIndex,
    serverTime: new Date(),
  };
}

export async function getAttemptResult(
  attemptId,
  userId,
  { requestId = 'system' } = {}
) {
  const attempt = await Attempt.findById(attemptId);
  if (!attempt) {
    throw new AppError('Examination attempt not found', 404);
  }
  if (String(attempt.userId) !== String(userId)) {
    await denyAttemptAccess(
      userId,
      attempt._id,
      'exam.result_read_denied',
      'You are not authorized to access this examination result',
      requestId
    );
  }

  if (attempt.status === 'in_progress') {
    if (isAttemptExpired(attempt)) {
      const { attempt: finalized } = await finalizeAttemptAtomic(
        attempt._id,
        userId,
        { isAutoExpiry: true, requestId }
      );
      return finalized;
    }
    throw new AppError(
      'Results are only available after submitting the examination',
      403
    );
  }

  return attempt;
}

export async function getStudentHistory(
  userId,
  { page = 1, limit = 10, requestId = 'system' } = {}
) {
  const activeAttempt = await Attempt.findOne({
    userId,
    status: 'in_progress',
  });
  await expireActiveAttemptIfNeeded(activeAttempt, userId, requestId);

  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(50, Math.max(1, Number(limit) || 10));

  const [attempts, total, statsAgg] = await Promise.all([
    Attempt.find({ userId })
      .select(
        'status startedAt expiresAt submittedAt score correctCount wrongCount unansweredCount timeTakenSeconds createdAt questions.questionId'
      )
      .sort({ createdAt: -1 })
      .skip((safePage - 1) * safeLimit)
      .limit(safeLimit)
      .lean(),
    Attempt.countDocuments({ userId }),
    Attempt.aggregate([
      {
        $match: {
          userId: new mongoose.Types.ObjectId(userId),
          status: 'submitted',
        },
      },
      {
        $project: {
          score: 1,
          submittedAt: 1,
          totalQuestions: { $size: '$questions' },
        },
      },
      {
        $group: {
          _id: null,
          submittedCount: { $sum: 1 },
          bestScore: { $max: '$score' },
          averageScore: { $avg: '$score' },
          bestPercentage: {
            $max: {
              $cond: [
                { $gt: ['$totalQuestions', 0] },
                { $multiply: [{ $divide: ['$score', '$totalQuestions'] }, 100] },
                0,
              ],
            },
          },
          averagePercentage: {
            $avg: {
              $cond: [
                { $gt: ['$totalQuestions', 0] },
                { $multiply: [{ $divide: ['$score', '$totalQuestions'] }, 100] },
                0,
              ],
            },
          },
          lastAttemptAt: { $max: '$submittedAt' },
        },
      },
    ]),
  ]);

  const agg = statsAgg[0];
  const stats = {
    totalAttempts: agg?.submittedCount || 0,
    bestScore: agg?.bestScore ?? 0,
    bestPercentage: agg?.bestPercentage ? Math.round(agg.bestPercentage) : 0,
    averageScore: agg?.averageScore ? Number(agg.averageScore.toFixed(1)) : 0,
    averagePercentage: agg?.averagePercentage
      ? Math.round(agg.averagePercentage)
      : 0,
    lastAttemptAt: agg?.lastAttemptAt || null,
  };

  return {
    attempts,
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.max(1, Math.ceil(total / safeLimit)),
    },
    stats,
  };
}
