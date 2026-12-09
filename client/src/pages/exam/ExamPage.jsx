import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Flag,
  Grid2X2,
  Loader2,
  Send,
  ShieldCheck,
  User as UserIcon,
  X,
} from 'lucide-react';
import Alert from '../../components/Alert.jsx';
import BrandLogo from '../../components/BrandLogo.jsx';
import ConfirmModal from '../../components/ConfirmModal.jsx';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import { useAuth } from '../../hooks/useAuth.js';
import { getApiErrorMessage } from '../../services/api.js';
import {
  fetchExamAttempt,
  saveExamAnswer,
  submitExamAttempt,
} from '../../services/examService.js';
import { formatCountdown } from '../../utils/formatters.js';

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

export default function ExamPage() {
  const { attemptId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [attempt, setAttempt] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [flaggedIds, setFlaggedIds] = useState({});
  const [remainingMs, setRemainingMs] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saveStatus, setSaveStatus] = useState('idle'); // 'idle' | 'saving' | 'saved' | 'error'
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const clockOffsetRef = useRef(0);
  const submittingRef = useRef(false);

  const finalizeExam = useCallback(async () => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    setError('');

    try {
      await submitExamAttempt(attemptId);
      navigate(`/exam/${attemptId}/result`, { replace: true });
    } catch (err) {
      if (err?.response?.status === 409) {
        navigate(`/exam/${attemptId}/result`, { replace: true });
        return;
      }
      submittingRef.current = false;
      setSubmitting(false);
      setConfirmOpen(false);
      setError(getApiErrorMessage(err, 'Failed to submit examination.'));
    }
  }, [attemptId, navigate]);

  useEffect(() => {
    let active = true;

    async function loadAttempt() {
      setLoading(true);
      setError('');
      try {
        const data = await fetchExamAttempt(attemptId);
        if (!active) return;

        if (data.redirectToResult || data.attempt?.status === 'submitted') {
          navigate(`/exam/${attemptId}/result`, { replace: true });
          return;
        }

        const loaded = data.attempt;
        const serverMs = new Date(loaded.serverTime).getTime();
        clockOffsetRef.current = serverMs - Date.now();
        const initialRemaining = Math.max(
          0,
          new Date(loaded.expiresAt).getTime() - (Date.now() + clockOffsetRef.current)
        );

        setAttempt(loaded);
        setRemainingMs(initialRemaining);
      } catch (err) {
        if (active) {
          setError(getApiErrorMessage(err, 'Failed to load examination.'));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadAttempt();
    return () => {
      active = false;
    };
  }, [attemptId, navigate]);

  useEffect(() => {
    if (!attempt?.expiresAt) return undefined;

    const expiresAtMs = new Date(attempt.expiresAt).getTime();

    const tick = () => {
      const nextRemaining = Math.max(
        0,
        expiresAtMs - (Date.now() + clockOffsetRef.current)
      );
      setRemainingMs(nextRemaining);
      if (nextRemaining <= 0) {
        finalizeExam();
      }
    };

    tick();
    const timerId = window.setInterval(tick, 500);
    return () => window.clearInterval(timerId);
  }, [attempt?.expiresAt, finalizeExam]);

  async function handleSelectOption(questionId, optionIndex) {
    if (!attempt || submitting || remainingMs === 0) return;

    const previousAttempt = attempt;
    setError('');
    setSaveStatus('saving');

    setAttempt((prev) => {
      if (!prev) return prev;
      const updatedQuestions = prev.questions.map((q) =>
        q.questionId === questionId
          ? { ...q, selectedOptionIndex: optionIndex }
          : q
      );
      const answeredCount = updatedQuestions.filter(
        (q) => q.selectedOptionIndex !== null && q.selectedOptionIndex !== undefined
      ).length;
      return {
        ...prev,
        answeredCount,
        questions: updatedQuestions,
      };
    });

    try {
      await saveExamAnswer(attemptId, {
        questionId,
        selectedOptionIndex: optionIndex,
      });
      setSaveStatus('saved');
    } catch (err) {
      if (err?.response?.status === 409) {
        finalizeExam();
        return;
      }
      setAttempt(previousAttempt);
      setSaveStatus('error');
      setError(getApiErrorMessage(err, 'Failed to save your answer.'));
    }
  }

  function toggleFlag(questionId) {
    setFlaggedIds((prev) => ({
      ...prev,
      [questionId]: !prev[questionId],
    }));
  }

  if (loading) {
    return <LoadingSpinner fullScreen label="Loading examination..." />;
  }

  if (!attempt) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="examly-card w-full max-w-md p-6 text-center">
          <Alert variant="error" message={error || 'Examination attempt unavailable.'} />
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="examly-btn-primary mt-4"
          >
            Return to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const questions = attempt.questions || [];
  const currentQuestion = questions[currentIndex];
  const answeredCount = questions.filter(
    (q) => q.selectedOptionIndex !== null && q.selectedOptionIndex !== undefined
  ).length;
  const unansweredCount = questions.length - answeredCount;
  const flaggedCount = questions.filter((q) => flaggedIds[q.questionId]).length;
  const progressPct =
    questions.length > 0 ? Math.round((answeredCount / questions.length) * 100) : 0;

  const isCriticalTime = remainingMs !== null && remainingMs <= 30 * 1000;
  const isWarningTime =
    remainingMs !== null && remainingMs > 30 * 1000 && remainingMs <= 2 * 60 * 1000;
  const isCurrentFlagged = Boolean(
    currentQuestion && flaggedIds[currentQuestion.questionId]
  );

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden flex flex-col overflow-x-hidden bg-slate-50 text-slate-900">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 h-16 shrink-0 border-b border-slate-200 bg-white shadow-sm">
        <div className="flex h-full items-center justify-between gap-2 px-3 sm:gap-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3 sm:gap-4">
            <BrandLogo size="md" />
            <div className="hidden h-5 w-px bg-slate-200 sm:block" />
            <span className="hidden text-sm font-semibold text-slate-900 sm:inline">
              Timed Examination
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-4">
            {user?.name ? (
              <div className="hidden items-center gap-1.5 text-sm text-slate-600 md:flex">
                <UserIcon className="h-4 w-4 text-slate-400" aria-hidden="true" />
                <span>{user.name}</span>
              </div>
            ) : null}

            <div className="hidden items-center gap-2 text-xs font-medium text-slate-600 md:flex">
              <span>
                {answeredCount} / {questions.length} answered
              </span>
            </div>

            <div
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 font-mono text-sm font-bold tabular-nums ${
                isCriticalTime
                  ? 'border-rose-200 bg-rose-50 text-rose-700'
                  : isWarningTime
                    ? 'border-amber-200 bg-amber-50 text-amber-700'
                    : 'border-slate-200 bg-slate-50 text-slate-900'
              }`}
              aria-live="polite"
            >
              <Clock className="h-4 w-4" aria-hidden="true" />
              <span>{formatCountdown(remainingMs)}</span>
            </div>

            <button
              type="button"
              onClick={() => setMobileNavOpen((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 lg:hidden"
              aria-expanded={mobileNavOpen}
              aria-label="Toggle question navigator"
            >
              <Grid2X2 className="h-4 w-4" aria-hidden="true" />
              <span>
                {currentIndex + 1}/{questions.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setConfirmOpen(true)}
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500 bg-white px-3.5 py-2 text-xs font-semibold text-rose-600 shadow-sm transition-colors hover:bg-rose-600 hover:text-white disabled:opacity-60 sm:px-4 sm:text-sm"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Submit Exam</span>
              <span className="sm:hidden">Submit</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Split Workspace */}
      <div className="flex flex-1 flex-col lg:flex-row lg:overflow-hidden">
        {/* Desktop Left Sidebar: Timer, Progress, Navigator */}
        <aside className="hidden w-80 shrink-0 flex-col border-r border-slate-200 bg-white lg:flex">
          <div className="border-b border-slate-200 bg-slate-50/50 p-6">
            <p className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <Clock className="h-4 w-4 text-indigo-600" aria-hidden="true" />
              Time Remaining
            </p>
            <div
              className={`font-mono text-4xl font-bold tracking-tight tabular-nums ${
                isCriticalTime
                  ? 'text-rose-600'
                  : isWarningTime
                    ? 'text-amber-600'
                    : 'text-slate-900'
              }`}
            >
              {formatCountdown(remainingMs)}
            </div>

            <div className="mt-5">
              <div className="mb-1.5 flex justify-between text-xs font-medium text-slate-600">
                <span>Overall Progress</span>
                <span className="font-mono">{progressPct}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full rounded-full bg-indigo-600 transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          </div>

          <div className="flex flex-1 flex-col overflow-y-auto p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">
                Question Navigator
              </h2>
              <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-medium text-slate-600">
                {answeredCount}/{questions.length} answered
              </span>
            </div>

            <div className="mb-5 flex flex-wrap gap-x-4 gap-y-2 text-xs font-medium text-slate-600">
              <div className="flex items-center gap-1.5">
                <span className="h-3 w-3 rounded border border-slate-300 bg-white" />
                <span>Unanswered ({unansweredCount})</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="h-3 w-3 rounded bg-indigo-600" />
                <span>Answered ({answeredCount})</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="h-3 w-3 rounded border border-amber-500 bg-amber-50" />
                <span>Flagged ({flaggedCount})</span>
              </div>
            </div>

            <div className="grid grid-cols-5 gap-2">
              {questions.map((q, idx) => {
                const isCurrent = idx === currentIndex;
                const isAnswered =
                  q.selectedOptionIndex !== null &&
                  q.selectedOptionIndex !== undefined;
                const isFlagged = Boolean(flaggedIds[q.questionId]);

                return (
                  <button
                    key={q.questionId}
                    type="button"
                    onClick={() => setCurrentIndex(idx)}
                    aria-label={`Question ${idx + 1}${isAnswered ? ', answered' : ', unanswered'}${isFlagged ? ', flagged' : ''}`}
                    className={`relative flex h-10 items-center justify-center rounded-lg text-sm font-semibold transition-all ${
                      isCurrent
                        ? 'border-2 border-indigo-600 bg-indigo-50 text-indigo-700 ring-2 ring-indigo-600/20'
                        : isAnswered
                          ? 'bg-indigo-600 text-white hover:bg-indigo-700'
                          : isFlagged
                            ? 'border border-amber-400 bg-amber-50 text-amber-800'
                            : 'border border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {idx + 1}
                    {isFlagged ? (
                      <span
                        className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full border-2 border-white bg-amber-500"
                        aria-hidden="true"
                      />
                    ) : null}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setConfirmOpen(true)}
              disabled={submitting}
              className="examly-btn-primary mt-auto w-full pt-2.5 pb-2.5"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              Submit Examination
            </button>
          </div>
        </aside>

        {/* Main Question Area */}
        <main className="flex-1 min-w-0 overflow-y-auto overflow-x-hidden bg-slate-50">
          <div className="mx-auto flex min-h-full max-w-4xl flex-col px-4 py-6 sm:px-8 lg:px-12 lg:py-10">
            <Alert variant="error" message={error} className="mb-5" />

            {/* Mobile Collapsible Question Navigator */}
            {mobileNavOpen ? (
              <div className="examly-card mb-5 p-4 lg:hidden">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-slate-900">
                    Question Navigator ({answeredCount}/{questions.length} answered)
                  </h2>
                  <button
                    type="button"
                    onClick={() => setMobileNavOpen(false)}
                    className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
                    aria-label="Close navigator"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <div className="grid grid-cols-5 gap-2">
                  {questions.map((q, idx) => {
                    const isCurrent = idx === currentIndex;
                    const isAnswered =
                      q.selectedOptionIndex !== null &&
                      q.selectedOptionIndex !== undefined;
                    const isFlagged = Boolean(flaggedIds[q.questionId]);
                    return (
                      <button
                        key={q.questionId}
                        type="button"
                        onClick={() => {
                          setCurrentIndex(idx);
                          setMobileNavOpen(false);
                        }}
                        className={`relative rounded-xl py-2 text-sm font-semibold transition-colors ${
                          isCurrent
                            ? 'bg-indigo-600 text-white ring-2 ring-indigo-300'
                            : isAnswered
                              ? 'border border-indigo-200 bg-indigo-50 text-indigo-700'
                              : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {idx + 1}
                        {isFlagged ? (
                          <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-amber-500" />
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}

            {/* White Question Card */}
            <div className="examly-card flex flex-1 flex-col p-6 sm:p-8 lg:p-10">
              <div className="mb-8 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-5">
                <div className="flex items-center gap-3">
                  <span className="rounded-md bg-indigo-50 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-indigo-700">
                    Question {currentIndex + 1} of {questions.length}
                  </span>
                  <span className="hidden border-l border-slate-300 pl-3 text-xs font-medium text-slate-500 sm:inline">
                    Multiple Choice
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1.5 text-xs font-medium">
                    {saveStatus === 'saving' ? (
                      <span className="inline-flex items-center gap-1 text-slate-500">
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                        Saving...
                      </span>
                    ) : saveStatus === 'saved' ? (
                      <span className="inline-flex items-center gap-1 text-emerald-600">
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Saved
                      </span>
                    ) : null}
                  </div>

                  {currentQuestion ? (
                    <button
                      type="button"
                      onClick={() => toggleFlag(currentQuestion.questionId)}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                        isCurrentFlagged
                          ? 'border-amber-200 bg-amber-50 text-amber-700'
                          : 'border-transparent text-slate-600 hover:border-amber-200 hover:bg-amber-50 hover:text-amber-700'
                      }`}
                    >
                      <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                      {isCurrentFlagged ? 'Flagged' : 'Flag for review'}
                    </button>
                  ) : null}
                </div>
              </div>

              <h2 className="mb-8 break-words text-xl font-medium leading-relaxed text-slate-900 sm:text-2xl">
                {currentQuestion?.questionText}
              </h2>

              {/* Answer Options */}
              <div className="mb-8 space-y-3.5" role="radiogroup" aria-label="Answer options">
                {currentQuestion?.options.map((optionText, optionIdx) => {
                  const isSelected =
                    currentQuestion.selectedOptionIndex === optionIdx;
                  return (
                    <button
                      key={`${currentQuestion.questionId}-${optionIdx}`}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      disabled={submitting}
                      onClick={() =>
                        handleSelectOption(currentQuestion.questionId, optionIdx)
                      }
                      className={`flex w-full min-w-0 items-start gap-3 sm:gap-4 rounded-xl border-2 p-4 text-left transition-all sm:p-5 ${
                        isSelected
                          ? 'border-indigo-600 bg-indigo-50/70 shadow-sm'
                          : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/70'
                      }`}
                    >
                      <span
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
                          isSelected
                            ? 'border-indigo-600 bg-white'
                            : 'border-slate-300 bg-white'
                        }`}
                      >
                        <span
                          className={`h-2.5 w-2.5 rounded-full transition-transform ${
                            isSelected ? 'scale-100 bg-indigo-600' : 'scale-0 bg-transparent'
                          }`}
                        />
                      </span>

                      <span className="min-w-0 flex-1 break-words text-base leading-relaxed text-slate-900 sm:text-lg">
                        <span
                          className={`mr-2.5 inline-block font-semibold ${
                            isSelected ? 'text-indigo-600' : 'text-slate-500'
                          }`}
                        >
                          {OPTION_LETTERS[optionIdx]}.
                        </span>
                        {optionText}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Navigation Footer */}
              <div className="mt-auto flex items-center justify-between border-t border-slate-200 pt-6">
                <button
                  type="button"
                  disabled={currentIndex === 0}
                  onClick={() => setCurrentIndex((idx) => Math.max(0, idx - 1))}
                  className="examly-btn-secondary py-2.5 px-5"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  Previous
                </button>

                {currentIndex < questions.length - 1 ? (
                  <button
                    type="button"
                    onClick={() =>
                      setCurrentIndex((idx) =>
                        Math.min(questions.length - 1, idx + 1)
                      )
                    }
                    className="examly-btn-primary py-2.5 px-7"
                  >
                    Next
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmOpen(true)}
                    disabled={submitting}
                    className="examly-btn-primary py-2.5 px-7"
                  >
                    <Send className="h-4 w-4" aria-hidden="true" />
                    Finish &amp; Submit
                  </button>
                )}
              </div>
            </div>

            <div className="mt-5 flex items-center justify-center gap-2 text-xs font-medium text-slate-500">
              <ShieldCheck className="h-4 w-4 text-emerald-600" aria-hidden="true" />
              <span>Answers sync securely with the server</span>
            </div>
          </div>
        </main>
      </div>

      <ConfirmModal
        open={confirmOpen}
        title="Submit Examination?"
        description={
          unansweredCount > 0
            ? `You have answered ${answeredCount} of ${questions.length} questions (${unansweredCount} unanswered). Once submitted, your answers cannot be changed.`
            : `You have answered all ${questions.length} questions. Once submitted, your examination will be graded immediately.`
        }
        confirmLabel="Submit Examination"
        cancelLabel="Continue Exam"
        loading={submitting}
        onConfirm={finalizeExam}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
