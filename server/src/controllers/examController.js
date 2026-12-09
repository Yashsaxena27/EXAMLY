import * as examService from '../services/examService.js';
import {
  serializeActiveAttempt,
  serializeAttemptResult,
  serializeHistoryItem,
} from '../utils/serializers.js';

export async function startExam(req, res, next) {
  try {
    const { resumed, attempt } = await examService.startOrResumeExam(
      req.user._id,
      { requestId: req.requestId }
    );
    return res.status(resumed ? 200 : 201).json({
      resumed,
      attempt: serializeActiveAttempt(attempt, new Date()),
    });
  } catch (error) {
    return next(error);
  }
}

export async function getActiveExam(req, res, next) {
  try {
    const { activeAttempt, autoSubmittedAttemptId } =
      await examService.getActiveExam(req.user._id, {
        requestId: req.requestId,
      });
    return res.status(200).json({
      activeAttempt: activeAttempt
        ? serializeActiveAttempt(activeAttempt, new Date())
        : null,
      autoSubmittedAttemptId,
      serverTime: new Date(),
    });
  } catch (error) {
    return next(error);
  }
}

export async function getExamAttempt(req, res, next) {
  try {
    const attempt = await examService.getAttemptById(
      req.params.attemptId,
      req.user._id,
      { requestId: req.requestId }
    );

    if (attempt.status === 'submitted') {
      return res.status(200).json({
        attempt: {
          id: String(attempt._id),
          status: attempt.status,
          startedAt: attempt.startedAt,
          expiresAt: attempt.expiresAt,
          submittedAt: attempt.submittedAt,
          totalQuestions: attempt.questions.length,
        },
        redirectToResult: true,
        serverTime: new Date(),
      });
    }

    return res.status(200).json({
      attempt: serializeActiveAttempt(attempt, new Date()),
      redirectToResult: false,
    });
  } catch (error) {
    return next(error);
  }
}

export async function saveAnswer(req, res, next) {
  try {
    const saved = await examService.saveAnswerAtomic(
      req.params.attemptId,
      req.user._id,
      req.body,
      { requestId: req.requestId }
    );
    return res.status(200).json(saved);
  } catch (error) {
    return next(error);
  }
}

export async function submitExam(req, res, next) {
  try {
    const { attempt } = await examService.finalizeAttemptAtomic(
      req.params.attemptId,
      req.user._id,
      { isAutoExpiry: false, requestId: req.requestId }
    );
    return res.status(200).json({
      result: serializeAttemptResult(attempt),
    });
  } catch (error) {
    return next(error);
  }
}

export async function getExamResult(req, res, next) {
  try {
    const attempt = await examService.getAttemptResult(
      req.params.attemptId,
      req.user._id,
      { requestId: req.requestId }
    );
    return res.status(200).json({
      result: serializeAttemptResult(attempt),
    });
  } catch (error) {
    return next(error);
  }
}

export async function getHistory(req, res, next) {
  try {
    const page = Number.parseInt(req.query.page, 10) || 1;
    const limit = Number.parseInt(req.query.limit, 10) || 10;

    const { attempts, pagination, stats } = await examService.getStudentHistory(
      req.user._id,
      { page, limit, requestId: req.requestId }
    );

    return res.status(200).json({
      attempts: attempts.map(serializeHistoryItem),
      pagination,
      stats,
    });
  } catch (error) {
    return next(error);
  }
}
