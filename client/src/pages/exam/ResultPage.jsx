import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  HelpCircle,
  MinusCircle,
  XCircle,
} from 'lucide-react';
import Alert from '../../components/Alert.jsx';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import StatCard from '../../components/StatCard.jsx';
import { getApiErrorMessage } from '../../services/api.js';
import { fetchExamResult } from '../../services/examService.js';
import { formatDateTime, formatDuration } from '../../utils/formatters.js';

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

export default function ResultPage() {
  const { attemptId } = useParams();
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadResult() {
      setLoading(true);
      setError('');
      try {
        const data = await fetchExamResult(attemptId);
        if (active) {
          setResult(data.result);
        }
      } catch (err) {
        if (active) {
          setError(getApiErrorMessage(err, 'Failed to load examination result.'));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadResult();
    return () => {
      active = false;
    };
  }, [attemptId]);

  if (loading) {
    return <LoadingSpinner label="Loading examination results..." />;
  }

  if (error || !result) {
    return (
      <div className="space-y-4">
        <Alert variant="error" message={error || 'Result not found.'} />
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <Link
            to="/history"
            className="mb-2 inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Attempt History
          </Link>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Examination Result
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Submitted on {formatDateTime(result.submittedAt)}
          </p>
        </div>

        <Link
          to="/dashboard"
          className="inline-flex items-center self-start rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
        >
          Return to Dashboard
        </Link>
      </div>

      <section className="rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-600 to-violet-600 p-6 text-white shadow-sm sm:p-8">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-100">
              Final Score
            </p>
            <div className="mt-2 flex items-baseline gap-3">
              <span className="text-4xl font-extrabold tabular-nums">
                {result.score} / {result.totalQuestions}
              </span>
              <span className="rounded-full bg-white/20 px-3 py-1 text-sm font-semibold tabular-nums">
                {result.percentage}%
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-xl bg-white/15 px-4 py-2.5 text-sm font-medium">
            <Clock className="h-4 w-4" aria-hidden="true" />
            <span>Time Taken: {formatDuration(result.timeTakenSeconds)}</span>
          </div>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Questions"
          value={result.totalQuestions}
          icon={HelpCircle}
          accent="indigo"
        />
        <StatCard
          label="Correct Answers"
          value={result.correctCount}
          icon={CheckCircle2}
          accent="emerald"
        />
        <StatCard
          label="Wrong Answers"
          value={result.wrongCount}
          icon={XCircle}
          accent="amber"
        />
        <StatCard
          label="Unanswered"
          value={result.unansweredCount}
          icon={MinusCircle}
          accent="violet"
        />
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-900">
          Detailed Question Review
        </h2>

        {result.questions.map((q) => (
          <article
            key={q.questionId}
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Question {q.questionNumber}
              </span>

              {q.isUnanswered ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                  <MinusCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  Unanswered
                </span>
              ) : q.isCorrect ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Correct
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
                  <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  Incorrect
                </span>
              )}
            </div>

            <h3 className="text-base font-semibold text-slate-900">
              {q.questionText}
            </h3>

            <div className="mt-4 grid gap-2.5">
              {q.options.map((opt, idx) => {
                const isCorrectOpt = idx === q.correctOptionIndex;
                const isSelectedOpt = idx === q.selectedOptionIndex;

                let style = 'border-slate-200 bg-white text-slate-700';
                if (isCorrectOpt) {
                  style = 'border-emerald-300 bg-emerald-50/70 text-emerald-900';
                } else if (isSelectedOpt && !q.isCorrect) {
                  style = 'border-rose-300 bg-rose-50/70 text-rose-900';
                }

                return (
                  <div
                    key={`${q.questionId}-opt-${idx}`}
                    className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-sm ${style}`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-white/80 text-xs font-bold text-slate-700 ring-1 ring-slate-200">
                        {OPTION_LETTERS[idx]}
                      </span>
                      <span>{opt}</span>
                    </div>

                    <div className="flex items-center gap-2 text-xs font-semibold">
                      {isSelectedOpt ? (
                        <span className="rounded bg-slate-900/10 px-2 py-0.5">
                          Your answer
                        </span>
                      ) : null}
                      {isCorrectOpt ? (
                        <span className="rounded bg-emerald-600 px-2 py-0.5 text-white">
                          Correct answer
                        </span>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-4 rounded-xl border border-indigo-100 bg-indigo-50/60 px-4 py-3 text-sm text-slate-700">
              <span className="font-semibold text-indigo-900">Explanation: </span>
              {q.explanation}
            </div>
          </article>
        ))}
      </section>
    </div>
  );
}
