import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Grid2X2,
  Loader2,
  Send,
  ShieldCheck,
  X,
} from 'lucide-react';
import Alert from '../../components/Alert.jsx';
import ConfirmModal from '../../components/ConfirmModal.jsx';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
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
  const navigate = useNavigate();

  const [attempt, setAttempt] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(0);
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

  if (loading) {
    return <LoadingSpinner fullScreen label="Loading examination..." />;
  }

  if (!attempt) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
          <Alert variant="error" message={error || 'Examination attempt unavailable.'} />
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="mt-4 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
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
  const progressPct =
    questions.length > 0 ? Math.round((answeredCount / questions.length) * 100) : 0;

  const isCriticalTime = remainingMs !== null && remainingMs <= 30 * 1000;
  const isWarningTime =
    remainingMs !== null && remainingMs > 30 * 1000 && remainingMs <= 2 * 60 * 1000;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <span className="block text-sm font-bold tracking-tight text-slate-900">
                EXAMLY
              </span>
              <span className="hidden text-xs text-slate-500 sm:block">
                Timed Assessment
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-4">
            <div className="hidden items-center gap-2 text-xs font-medium text-slate-600 md:flex">
              <span>
                {answeredCount} / {questions.length} answered
              </span>
              <div className="h-2 w-28 overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full rounded-full bg-indigo-600 transition-all"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            <div
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-sm font-bold tabular-nums ${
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
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60 sm:px-4 sm:text-sm"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Submit Exam</span>
              <span className="sm:hidden">Submit</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:py-8">
        <Alert variant="error" message={error} className="mb-5" />

        {mobileNavOpen ? (
          <div className="mb-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:hidden">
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
                return (
                  <button
                    key={q.questionId}
                    type="button"
                    onClick={() => {
                      setCurrentIndex(idx);
                      setMobileNavOpen(false);
                    }}
                    className={`rounded-xl py-2 text-sm font-semibold transition-colors ${
                      isCurrent
                        ? 'bg-indigo-600 text-white ring-2 ring-indigo-300'
                        : isAnswered
                          ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                          : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        <div className="grid gap-6 lg:grid-cols-12">
          <section className="lg:col-span-8">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
              <div className="mb-6 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
                <span className="inline-flex items-center rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                  Question {currentIndex + 1} of {questions.length}
                </span>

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
              </div>

              <h1 className="text-lg font-semibold leading-relaxed text-slate-900 sm:text-xl">
                {currentQuestion?.questionText}
              </h1>

              <div className="mt-6 space-y-3" role="radiogroup" aria-label="Answer options">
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
                      className={`flex w-full items-start gap-3.5 rounded-xl border p-4 text-left transition-all ${
                        isSelected
                          ? 'border-indigo-600 bg-indigo-50/70 ring-1 ring-indigo-600'
                          : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                          isSelected
                            ? 'bg-indigo-600 text-white'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {OPTION_LETTERS[optionIdx]}
                      </span>
                      <span className="pt-0.5 text-sm leading-relaxed text-slate-800 sm:text-base">
                        {optionText}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-8 flex items-center justify-between border-t border-slate-100 pt-6">
                <button
                  type="button"
                  disabled={currentIndex === 0}
                  onClick={() => setCurrentIndex((idx) => Math.max(0, idx - 1))}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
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
                    className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
                  >
                    Next
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmOpen(true)}
                    disabled={submitting}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-violet-700 disabled:opacity-60"
                  >
                    <Send className="h-4 w-4" aria-hidden="true" />
                    Finish & Submit
                  </button>
                )}
              </div>
            </div>
          </section>

          <aside className="hidden lg:col-span-4 lg:block">
            <div className="sticky top-24 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900">
                  Question Navigator
                </h2>
                <span className="text-xs font-medium text-slate-500">
                  {answeredCount}/{questions.length} answered
                </span>
              </div>

              <div className="mt-4 grid grid-cols-5 gap-2.5">
                {questions.map((q, idx) => {
                  const isCurrent = idx === currentIndex;
                  const isAnswered =
                    q.selectedOptionIndex !== null &&
                    q.selectedOptionIndex !== undefined;

                  return (
                    <button
                      key={q.questionId}
                      type="button"
                      onClick={() => setCurrentIndex(idx)}
                      className={`flex h-10 items-center justify-center rounded-xl text-sm font-semibold transition-colors ${
                        isCurrent
                          ? 'bg-indigo-600 text-white ring-2 ring-indigo-300'
                          : isAnswered
                            ? 'border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
                            : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                      aria-label={`Question ${idx + 1}${isAnswered ? ', answered' : ', unanswered'}`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>

              <div className="mt-6 space-y-2 border-t border-slate-100 pt-4 text-xs text-slate-600">
                <div className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded bg-indigo-600" />
                  <span>Current question</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded border border-indigo-200 bg-indigo-50" />
                  <span>Answered ({answeredCount})</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded border border-slate-200 bg-white" />
                  <span>Unanswered ({unansweredCount})</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setConfirmOpen(true)}
                disabled={submitting}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                Submit Examination
              </button>
            </div>
          </aside>
        </div>
      </main>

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
