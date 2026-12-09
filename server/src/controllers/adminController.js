import Question from '../models/Question.js';
import User from '../models/User.js';
import Attempt from '../models/Attempt.js';
import { AppError } from '../middleware/errorHandler.js';
import { queryAuditLogs, recordAuditEvent } from '../services/auditService.js';
import { serializeAdminQuestion, serializeAuditLog } from '../utils/serializers.js';

export async function getAdminDashboard(_req, res, next) {
  try {
    const [
      totalStudents,
      totalQuestions,
      activeQuestions,
      totalSubmittedAttempts,
      scoreAgg,
      recentAttemptsRaw,
    ] = await Promise.all([
      User.countDocuments({ role: 'student' }),
      Question.countDocuments(),
      Question.countDocuments({ isActive: true }),
      Attempt.countDocuments({ status: 'submitted' }),
      Attempt.aggregate([
        { $match: { status: 'submitted' } },
        {
          $project: {
            score: 1,
            totalQuestions: { $size: '$questions' },
          },
        },
        {
          $group: {
            _id: null,
            avgScore: { $avg: '$score' },
            avgPercentage: {
              $avg: {
                $cond: [
                  { $gt: ['$totalQuestions', 0] },
                  { $multiply: [{ $divide: ['$score', '$totalQuestions'] }, 100] },
                  0,
                ],
              },
            },
          },
        },
      ]),
      Attempt.find({ status: 'submitted' })
        .select('userId score submittedAt timeTakenSeconds questions.questionId')
        .sort({ submittedAt: -1 })
        .limit(8)
        .populate('userId', 'name email')
        .lean(),
    ]);

    const averageScore = scoreAgg[0]?.avgScore
      ? Number(scoreAgg[0].avgScore.toFixed(2))
      : 0;
    const averagePercentage = scoreAgg[0]?.avgPercentage
      ? Math.round(scoreAgg[0].avgPercentage)
      : 0;

    const recentAttempts = recentAttemptsRaw.map((attempt) => ({
      id: String(attempt._id),
      studentName: attempt.userId?.name || 'Unknown Student',
      studentEmail: attempt.userId?.email || '',
      score: attempt.score,
      totalQuestions: attempt.questions?.length || 10,
      percentage:
        attempt.questions?.length > 0
          ? Math.round((attempt.score / attempt.questions.length) * 100)
          : 0,
      submittedAt: attempt.submittedAt,
      timeTakenSeconds: attempt.timeTakenSeconds,
    }));

    return res.status(200).json({
      stats: {
        totalStudents,
        totalQuestions,
        activeQuestions,
        totalSubmittedAttempts,
        averageScore,
        averagePercentage,
      },
      recentAttempts,
    });
  } catch (error) {
    return next(error);
  }
}

export async function listQuestions(req, res, next) {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(
      100,
      Math.max(1, Number.parseInt(req.query.limit, 10) || 50)
    );
    const filter = {};
    const category =
      typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const difficulty =
      typeof req.query.difficulty === 'string' ? req.query.difficulty.trim() : '';
    const isActiveParam =
      typeof req.query.isActive === 'string' ? req.query.isActive.trim() : '';
    const searchParam =
      typeof req.query.search === 'string' ? req.query.search.trim() : '';

    if (category && category !== 'all' && category.length <= 60) {
      filter.category = category;
    }
    if (['easy', 'medium', 'hard'].includes(difficulty)) {
      filter.difficulty = difficulty;
    }
    if (isActiveParam === 'true') {
      filter.isActive = true;
    } else if (isActiveParam === 'false') {
      filter.isActive = false;
    }
    if (searchParam) {
      const boundedSearch = searchParam.slice(0, 200);
      const escaped = boundedSearch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.questionText = { $regex: escaped, $options: 'i' };
    }

    const [questions, total] = await Promise.all([
      Question.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Question.countDocuments(filter),
    ]);

    return res.status(200).json({
      questions: questions.map(serializeAdminQuestion),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (error) {
    return next(error);
  }
}

export async function createQuestion(req, res, next) {
  try {
    const {
      questionText,
      options,
      correctOptionIndex,
      explanation,
      category,
      difficulty,
      isActive,
    } = req.body;

    const question = await Question.create({
      questionText,
      options,
      correctOptionIndex,
      explanation,
      category,
      difficulty,
      isActive,
    });

    await recordAuditEvent({
      actorId: req.user._id,
      eventType: 'ADMIN_QUESTION_CREATED',
      action: 'admin.question.create',
      resourceType: 'question',
      resourceId: String(question._id),
      outcome: 'success',
      requestId: req.requestId,
      metadata: {
        category: question.category,
        difficulty: question.difficulty,
        isActive: question.isActive,
      },
    });

    return res.status(201).json({
      question: serializeAdminQuestion(question),
    });
  } catch (error) {
    return next(error);
  }
}

export async function updateQuestion(req, res, next) {
  try {
    const allowedFields = [
      'questionText',
      'options',
      'correctOptionIndex',
      'explanation',
      'category',
      'difficulty',
      'isActive',
    ];

    const updates = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    const question = await Question.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      { returnDocument: 'after', runValidators: true }
    );

    if (!question) {
      return next(new AppError('Question not found', 404));
    }

    await recordAuditEvent({
      actorId: req.user._id,
      eventType: 'ADMIN_QUESTION_UPDATED',
      action: 'admin.question.update',
      resourceType: 'question',
      resourceId: String(question._id),
      outcome: 'success',
      requestId: req.requestId,
      metadata: {
        updatedFields: Object.keys(updates),
      },
    });

    return res.status(200).json({
      question: serializeAdminQuestion(question),
    });
  } catch (error) {
    return next(error);
  }
}

export async function deleteQuestion(req, res, next) {
  try {
    const question = await Question.findByIdAndDelete(req.params.id);
    if (!question) {
      return next(new AppError('Question not found', 404));
    }

    await recordAuditEvent({
      actorId: req.user._id,
      eventType: 'ADMIN_QUESTION_DELETED',
      action: 'admin.question.delete',
      resourceType: 'question',
      resourceId: String(question._id),
      outcome: 'success',
      requestId: req.requestId,
      metadata: {
        category: question.category,
        difficulty: question.difficulty,
      },
    });

    return res.status(200).json({
      message: 'Question deleted successfully',
      deletedId: String(question._id),
    });
  } catch (error) {
    return next(error);
  }
}

export async function getAuditLogs(req, res, next) {
  try {
    const { page, limit, eventType, action, outcome, from, to } = req.query;
    const { logs, pagination } = await queryAuditLogs({
      page,
      limit,
      eventType,
      action,
      outcome,
      from,
      to,
    });

    return res.status(200).json({
      logs: logs.map(serializeAuditLog),
      pagination,
    });
  } catch (error) {
    return next(error);
  }
}
