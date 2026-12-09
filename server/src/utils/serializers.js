export function serializeUser(user) {
  return {
    id: String(user._id || user.id),
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  };
}

export function serializeAdminQuestion(question) {
  return {
    id: String(question._id || question.id),
    questionText: question.questionText,
    options: [...question.options],
    correctOptionIndex: question.correctOptionIndex,
    explanation: question.explanation,
    category: question.category,
    difficulty: question.difficulty,
    isActive: Boolean(question.isActive),
    createdAt: question.createdAt,
    updatedAt: question.updatedAt,
  };
}

export function serializeActiveAttempt(attempt, serverTime = new Date()) {
  const answeredCount = attempt.questions.reduce(
    (count, q) =>
      q.selectedOptionIndex !== null && q.selectedOptionIndex !== undefined
        ? count + 1
        : count,
    0
  );

  return {
    id: String(attempt._id),
    status: attempt.status,
    startedAt: attempt.startedAt,
    expiresAt: attempt.expiresAt,
    serverTime,
    totalQuestions: attempt.questions.length,
    answeredCount,
    questions: attempt.questions.map((q, index) => ({
      questionNumber: index + 1,
      questionId: String(q.questionId),
      questionText: q.questionText,
      options: [...q.options],
      selectedOptionIndex:
        q.selectedOptionIndex !== null && q.selectedOptionIndex !== undefined
          ? q.selectedOptionIndex
          : null,
    })),
  };
}

export function serializeAttemptResult(attempt) {
  if (attempt.status !== 'submitted') {
    throw new Error('Cannot serialize result review before attempt submission');
  }

  const totalQuestions = attempt.questions.length;
  const percentage =
    totalQuestions > 0 ? Math.round((attempt.score / totalQuestions) * 100) : 0;

  return {
    id: String(attempt._id),
    status: attempt.status,
    startedAt: attempt.startedAt,
    expiresAt: attempt.expiresAt,
    submittedAt: attempt.submittedAt,
    totalQuestions,
    score: attempt.score,
    correctCount: attempt.correctCount,
    wrongCount: attempt.wrongCount,
    unansweredCount: attempt.unansweredCount,
    percentage,
    timeTakenSeconds: attempt.timeTakenSeconds,
    questions: attempt.questions.map((q, index) => {
      const isUnanswered =
        q.selectedOptionIndex === null || q.selectedOptionIndex === undefined;
      const isCorrect =
        !isUnanswered && q.selectedOptionIndex === q.correctOptionIndex;

      return {
        questionNumber: index + 1,
        questionId: String(q.questionId),
        questionText: q.questionText,
        options: [...q.options],
        selectedOptionIndex: isUnanswered ? null : q.selectedOptionIndex,
        correctOptionIndex: q.correctOptionIndex,
        isCorrect,
        isUnanswered,
        explanation: q.explanation,
      };
    }),
  };
}

export function serializeHistoryItem(attempt) {
  const totalQuestions = attempt.questions?.length || 10;
  const percentage =
    attempt.status === 'submitted' && totalQuestions > 0
      ? Math.round((attempt.score / totalQuestions) * 100)
      : 0;

  return {
    id: String(attempt._id),
    status: attempt.status,
    startedAt: attempt.startedAt,
    expiresAt: attempt.expiresAt,
    submittedAt: attempt.submittedAt,
    totalQuestions,
    score: attempt.score,
    correctCount: attempt.correctCount,
    wrongCount: attempt.wrongCount,
    unansweredCount: attempt.unansweredCount,
    percentage,
    timeTakenSeconds: attempt.timeTakenSeconds,
    createdAt: attempt.createdAt,
  };
}

export function serializeAuditLog(entry) {
  const actor =
    entry.actorId && typeof entry.actorId === 'object' && entry.actorId._id
      ? {
          id: String(entry.actorId._id),
          name: entry.actorId.name,
          email: entry.actorId.email,
          role: entry.actorId.role,
        }
      : entry.actorId
        ? { id: String(entry.actorId) }
        : null;

  return {
    id: String(entry._id),
    actorId: actor ? actor.id : null,
    actor,
    eventType: entry.eventType,
    action: entry.action,
    resourceType: entry.resourceType,
    resourceId: entry.resourceId || null,
    outcome: entry.outcome,
    requestId: entry.requestId,
    timestamp: entry.timestamp,
    metadata: entry.metadata || {},
  };
}
