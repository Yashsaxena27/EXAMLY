import mongoose from 'mongoose';
import Attempt from '../models/Attempt.js';
import Question from '../models/Question.js';
import User from '../models/User.js';

function roundMetric(value, decimals = 1) {
  if (!Number.isFinite(value)) return 0;
  return Number(value.toFixed(decimals));
}

function buildSnapshotPerformanceStages(matchStage) {
  return [
    { $match: matchStage },
    { $unwind: '$questions' },
    {
      $project: {
        category: { $ifNull: ['$questions.category', 'General'] },
        difficulty: { $ifNull: ['$questions.difficulty', 'medium'] },
        isAnswered: {
          $and: [
            { $ne: ['$questions.selectedOptionIndex', null] },
            { $ne: [{ $type: '$questions.selectedOptionIndex' }, 'missing'] },
          ],
        },
        isCorrect: {
          $and: [
            { $ne: ['$questions.selectedOptionIndex', null] },
            { $ne: [{ $type: '$questions.selectedOptionIndex' }, 'missing'] },
            {
              $eq: [
                '$questions.selectedOptionIndex',
                '$questions.correctOptionIndex',
              ],
            },
          ],
        },
      },
    },
  ];
}

export async function getAdminAnalyticsOverview() {
  const [
    totalStudents,
    totalQuestions,
    activeQuestions,
    totalSubmittedAttempts,
    totalInProgressAttempts,
    summaryAgg,
    scoreDistAgg,
    difficultyAgg,
  ] = await Promise.all([
    User.countDocuments({ role: 'student' }),
    Question.countDocuments(),
    Question.countDocuments({ isActive: true }),
    Attempt.countDocuments({ status: 'submitted' }),
    Attempt.countDocuments({ status: 'in_progress' }),
    Attempt.aggregate([
      { $match: { status: 'submitted' } },
      {
        $project: {
          score: 1,
          timeTakenSeconds: 1,
          totalQuestions: { $size: '$questions' },
        },
      },
      {
        $group: {
          _id: null,
          averageScore: { $avg: '$score' },
          averageTimeTakenSeconds: { $avg: '$timeTakenSeconds' },
          averagePercentage: {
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
    Attempt.aggregate([
      { $match: { status: 'submitted' } },
      {
        $project: {
          percentage: {
            $cond: [
              { $gt: [{ $size: '$questions' }, 0] },
              {
                $multiply: [
                  { $divide: ['$score', { $size: '$questions' }] },
                  100,
                ],
              },
              0,
            ],
          },
        },
      },
      {
        $bucket: {
          groupBy: '$percentage',
          boundaries: [0, 40, 60, 80, 101],
          default: 'other',
          output: { count: { $sum: 1 } },
        },
      },
    ]),
    Attempt.aggregate([
      ...buildSnapshotPerformanceStages({ status: 'submitted' }),
      {
        $group: {
          _id: '$difficulty',
          totalQuestions: { $sum: 1 },
          answeredQuestions: { $sum: { $cond: ['$isAnswered', 1, 0] } },
          correctCount: { $sum: { $cond: ['$isCorrect', 1, 0] } },
        },
      },
      { $sort: { _id: 1 } },
    ]),
  ]);

  const totalAttemptsStarted = totalSubmittedAttempts + totalInProgressAttempts;
  const completionRate =
    totalAttemptsStarted > 0
      ? roundMetric((totalSubmittedAttempts / totalAttemptsStarted) * 100)
      : 0;

  const bucketLabels = {
    0: '0-39%',
    40: '40-59%',
    60: '60-79%',
    80: '80-100%',
  };
  const bucketCounts = new Map(
    scoreDistAgg.map((b) => [b._id, b.count])
  );
  const scoreDistribution = [0, 40, 60, 80].map((boundary) => ({
    band: bucketLabels[boundary],
    count: bucketCounts.get(boundary) || 0,
  }));

  const difficultyPerformance = difficultyAgg.map((d) => ({
    difficulty: d._id,
    totalQuestions: d.totalQuestions,
    answeredQuestions: d.answeredQuestions,
    correctCount: d.correctCount,
    accuracyPercentage:
      d.totalQuestions > 0
        ? roundMetric((d.correctCount / d.totalQuestions) * 100)
        : 0,
  }));

  const summary = summaryAgg[0];

  return {
    overview: {
      totalStudents,
      totalQuestions,
      activeQuestions,
      totalSubmittedAttempts,
      totalInProgressAttempts,
      completionRate,
      averageScore: summary ? roundMetric(summary.averageScore, 2) : 0,
      averagePercentage: summary ? Math.round(summary.averagePercentage) : 0,
      averageTimeTakenSeconds: summary
        ? Math.round(summary.averageTimeTakenSeconds)
        : 0,
    },
    scoreDistribution,
    difficultyPerformance,
  };
}

export async function getAdminCategoryAnalytics() {
  const [bankStats, snapshotStats] = await Promise.all([
    Question.aggregate([
      {
        $group: {
          _id: '$category',
          totalQuestions: { $sum: 1 },
          activeQuestions: { $sum: { $cond: ['$isActive', 1, 0] } },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Attempt.aggregate([
      ...buildSnapshotPerformanceStages({ status: 'submitted' }),
      {
        $group: {
          _id: '$category',
          totalAppearances: { $sum: 1 },
          answeredCount: { $sum: { $cond: ['$isAnswered', 1, 0] } },
          correctCount: { $sum: { $cond: ['$isCorrect', 1, 0] } },
        },
      },
      { $sort: { _id: 1 } },
    ]),
  ]);

  const map = new Map();
  for (const item of bankStats) {
    map.set(item._id, {
      category: item._id,
      bankTotalQuestions: item.totalQuestions,
      bankActiveQuestions: item.activeQuestions,
      attemptAppearances: 0,
      answeredCount: 0,
      correctCount: 0,
      accuracyPercentage: 0,
    });
  }

  for (const item of snapshotStats) {
    const existing = map.get(item._id) || {
      category: item._id,
      bankTotalQuestions: 0,
      bankActiveQuestions: 0,
      attemptAppearances: 0,
      answeredCount: 0,
      correctCount: 0,
      accuracyPercentage: 0,
    };
    existing.attemptAppearances = item.totalAppearances;
    existing.answeredCount = item.answeredCount;
    existing.correctCount = item.correctCount;
    existing.accuracyPercentage =
      item.totalAppearances > 0
        ? roundMetric((item.correctCount / item.totalAppearances) * 100)
        : 0;
    map.set(item._id, existing);
  }

  return {
    categories: [...map.values()].sort((a, b) =>
      a.category.localeCompare(b.category)
    ),
  };
}

export async function getAdminAttemptAnalytics({
  page = 1,
  limit = 20,
  status = 'all',
} = {}) {
  const safePage = Math.max(1, Number.parseInt(page, 10) || 1);
  const safeLimit = Math.min(50, Math.max(1, Number.parseInt(limit, 10) || 20));
  const filter = {};
  if (status === 'submitted' || status === 'in_progress') {
    filter.status = status;
  }

  const fourteenDaysAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);

  const [attemptsRaw, total, dailyTrendAgg] = await Promise.all([
    Attempt.find(filter)
      .select(
        'userId status score timeTakenSeconds startedAt submittedAt questions.questionId'
      )
      .sort({ createdAt: -1 })
      .skip((safePage - 1) * safeLimit)
      .limit(safeLimit)
      .populate('userId', 'name')
      .lean(),
    Attempt.countDocuments(filter),
    Attempt.aggregate([
      {
        $match: {
          status: 'submitted',
          submittedAt: { $gte: fourteenDaysAgo },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$submittedAt' },
          },
          submittedCount: { $sum: 1 },
          averageScore: { $avg: '$score' },
        },
      },
      { $sort: { _id: 1 } },
    ]),
  ]);

  const recentAttempts = attemptsRaw.map((attempt) => {
    const totalQuestions = attempt.questions?.length || 10;
    return {
      id: String(attempt._id),
      studentId: attempt.userId?._id ? String(attempt.userId._id) : null,
      studentName: attempt.userId?.name || 'Unknown Student',
      status: attempt.status,
      score: attempt.status === 'submitted' ? attempt.score : null,
      totalQuestions,
      percentage:
        attempt.status === 'submitted' && totalQuestions > 0
          ? Math.round((attempt.score / totalQuestions) * 100)
          : null,
      timeTakenSeconds:
        attempt.status === 'submitted' ? attempt.timeTakenSeconds : null,
      startedAt: attempt.startedAt,
      submittedAt: attempt.submittedAt,
    };
  });

  const dailyTrend = dailyTrendAgg.map((entry) => ({
    date: entry._id,
    submittedCount: entry.submittedCount,
    averageScore: roundMetric(entry.averageScore, 2),
  }));

  return {
    attempts: recentAttempts,
    dailyTrend,
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.max(1, Math.ceil(total / safeLimit)),
    },
  };
}

export async function getStudentPerformanceAnalytics(userId) {
  const userObjectId = new mongoose.Types.ObjectId(userId);

  const [submittedAttempts, inProgressAttempts, topicAgg, difficultyAgg] =
    await Promise.all([
      Attempt.find({ userId: userObjectId, status: 'submitted' })
        .sort({ submittedAt: 1 })
        .select('score correctCount wrongCount unansweredCount timeTakenSeconds startedAt submittedAt questions.questionId')
        .lean(),
      Attempt.countDocuments({ userId: userObjectId, status: 'in_progress' }),
      Attempt.aggregate([
        ...buildSnapshotPerformanceStages({
          userId: userObjectId,
          status: 'submitted',
        }),
        {
          $group: {
            _id: '$category',
            totalQuestions: { $sum: 1 },
            answeredQuestions: { $sum: { $cond: ['$isAnswered', 1, 0] } },
            correctCount: { $sum: { $cond: ['$isCorrect', 1, 0] } },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Attempt.aggregate([
        ...buildSnapshotPerformanceStages({
          userId: userObjectId,
          status: 'submitted',
        }),
        {
          $group: {
            _id: '$difficulty',
            totalQuestions: { $sum: 1 },
            answeredQuestions: { $sum: { $cond: ['$isAnswered', 1, 0] } },
            correctCount: { $sum: { $cond: ['$isCorrect', 1, 0] } },
          },
        },
        { $sort: { _id: 1 } },
      ]),
    ]);

  const submittedCount = submittedAttempts.length;
  const totalStarted = submittedCount + inProgressAttempts;
  const completionRate =
    totalStarted > 0 ? roundMetric((submittedCount / totalStarted) * 100) : 0;

  let bestScore = 0;
  let bestPercentage = 0;
  let totalScoreSum = 0;
  let totalPercentageSum = 0;
  let totalTimeSum = 0;

  const scoreHistory = submittedAttempts.map((attempt) => {
    const totalQuestions = attempt.questions?.length || 10;
    const percentage =
      totalQuestions > 0 ? Math.round((attempt.score / totalQuestions) * 100) : 0;

    if (attempt.score > bestScore) bestScore = attempt.score;
    if (percentage > bestPercentage) bestPercentage = percentage;
    totalScoreSum += attempt.score;
    totalPercentageSum += percentage;
    totalTimeSum += attempt.timeTakenSeconds || 0;

    return {
      attemptId: String(attempt._id),
      score: attempt.score,
      totalQuestions,
      percentage,
      timeTakenSeconds: attempt.timeTakenSeconds,
      submittedAt: attempt.submittedAt,
    };
  });

  const topicPerformance = topicAgg.map((t) => ({
    category: t._id,
    totalQuestions: t.totalQuestions,
    answeredQuestions: t.answeredQuestions,
    correctCount: t.correctCount,
    accuracyPercentage:
      t.totalQuestions > 0
        ? roundMetric((t.correctCount / t.totalQuestions) * 100)
        : 0,
  }));

  const sortedByAccuracy = [...topicPerformance].sort(
    (a, b) =>
      b.accuracyPercentage - a.accuracyPercentage ||
      b.totalQuestions - a.totalQuestions
  );

  const strengths = sortedByAccuracy
    .filter((t) => t.accuracyPercentage >= 60)
    .slice(0, 3);
  const strengthCategories = new Set(strengths.map((s) => s.category));

  const weaknesses = [...topicPerformance]
    .filter((t) => !strengthCategories.has(t.category) && t.accuracyPercentage < 60)
    .sort(
      (a, b) =>
        a.accuracyPercentage - b.accuracyPercentage ||
        b.totalQuestions - a.totalQuestions
    )
    .slice(0, 3);

  const difficultyBreakdown = difficultyAgg.map((d) => ({
    difficulty: d._id,
    totalQuestions: d.totalQuestions,
    answeredQuestions: d.answeredQuestions,
    correctCount: d.correctCount,
    accuracyPercentage:
      d.totalQuestions > 0
        ? roundMetric((d.correctCount / d.totalQuestions) * 100)
        : 0,
  }));

  return {
    completion: {
      submittedAttempts: submittedCount,
      inProgressAttempts,
      completionRate,
      bestScore,
      bestPercentage,
      averageScore:
        submittedCount > 0 ? roundMetric(totalScoreSum / submittedCount, 1) : 0,
      averagePercentage:
        submittedCount > 0 ? Math.round(totalPercentageSum / submittedCount) : 0,
      averageTimeTakenSeconds:
        submittedCount > 0 ? Math.round(totalTimeSum / submittedCount) : 0,
    },
    scoreHistory,
    topicPerformance,
    strengths,
    weaknesses,
    difficultyBreakdown,
  };
}

export async function getAdminStudents({
  page = 1,
  limit = 20,
  search = '',
} = {}) {
  const safePage = Math.max(1, Number.parseInt(page, 10) || 1);
  const safeLimit = Math.min(50, Math.max(1, Number.parseInt(limit, 10) || 20));
  const filter = { role: 'student' };

  if (typeof search === 'string' && search.trim()) {
    const escaped = search
      .trim()
      .slice(0, 120)
      .replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = [
      { name: { $regex: escaped, $options: 'i' } },
      { email: { $regex: escaped, $options: 'i' } },
    ];
  }

  const [students, total] = await Promise.all([
    User.find(filter)
      .select('name email createdAt')
      .sort({ createdAt: -1 })
      .skip((safePage - 1) * safeLimit)
      .limit(safeLimit)
      .lean(),
    User.countDocuments(filter),
  ]);

  const studentIds = students.map((s) => s._id);
  const attemptStats =
    studentIds.length > 0
      ? await Attempt.aggregate([
          { $match: { userId: { $in: studentIds } } },
          {
            $group: {
              _id: '$userId',
              submittedCount: {
                $sum: { $cond: [{ $eq: ['$status', 'submitted'] }, 1, 0] },
              },
              inProgressCount: {
                $sum: { $cond: [{ $eq: ['$status', 'in_progress'] }, 1, 0] },
              },
              bestScore: {
                $max: {
                  $cond: [{ $eq: ['$status', 'submitted'] }, '$score', null],
                },
              },
              avgScore: {
                $avg: {
                  $cond: [{ $eq: ['$status', 'submitted'] }, '$score', null],
                },
              },
              lastAttemptAt: { $max: '$createdAt' },
            },
          },
        ])
      : [];

  const statsMap = new Map(attemptStats.map((s) => [String(s._id), s]));

  const formatted = students.map((student) => {
    const st = statsMap.get(String(student._id));
    return {
      id: String(student._id),
      name: student.name,
      email: student.email,
      createdAt: student.createdAt,
      submittedAttempts: st?.submittedCount || 0,
      inProgressAttempts: st?.inProgressCount || 0,
      bestScore: st?.bestScore ?? 0,
      averageScore: st?.avgScore !== null && st?.avgScore !== undefined
        ? roundMetric(st.avgScore, 1)
        : 0,
      lastAttemptAt: st?.lastAttemptAt || null,
    };
  });

  return {
    students: formatted,
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.max(1, Math.ceil(total / safeLimit)),
    },
  };
}
