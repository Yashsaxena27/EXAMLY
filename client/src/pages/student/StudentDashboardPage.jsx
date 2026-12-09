import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  FileQuestion,
  Percent,
  Play,
  RotateCcw,
  Target,
} from 'lucide-react';
import Alert from '../../components/Alert.jsx';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import ProgressRing from '../../components/ProgressRing.jsx';
import StatCard from '../../components/StatCard.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { useAuth } from '../../hooks/useAuth.js';
import { getApiErrorMessage } from '../../services/api.js';
import {
  fetchActiveExam,
  fetchAttemptHistory,
  fetchStudentAnalytics,
  startExam,
} from '../../services/examService.js';
import {
  formatCountdown,
  formatDateTime,
  formatDuration,
} from '../../utils/formatters.js';

export default function StudentDashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [activeAttempt, setActiveAttempt] = useState(null);
  const [remainingMs, setRemainingMs] = useState(null);
  const [recentAttempts, setRecentAttempts] = useState([]);
  const [stats, setStats] = useState({
    totalAttempts: 0,
    bestScore: 0,
    bestPercentage: 0,
    averageScore: 0,
    averagePercentage: 0,
    lastAttemptAt: null,
  });
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setError('');
    try {
      const [activeData, historyData, analyticsData] = await Promise.all([
        fetchActiveExam(),
        fetchAttemptHistory({ page: 1, limit: 5 }),
        fetchStudentAnalytics().catch(() => null),
      ]);

      const active = activeData.activeAttempt || null;
      setActiveAttempt(active);

      if (active?.expiresAt && active?.serverTime) {
        const offset = new Date(active.serverTime).getTime() - Date.now();
        setRemainingMs(
          Math.max(0, new Date(active.expiresAt).getTime() - (Date.now() + offset))
        );
      } else {
        setRemainingMs(null);
      }

      setRecentAttempts(historyData.attempts || []);
      if (historyData.stats) {
        setStats(historyData.stats);
      }
      if (analyticsData) {
        setAnalytics(analyticsData);
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load dashboard data.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    if (!activeAttempt?.expiresAt) return undefined;
    const offset = activeAttempt.serverTime
      ? new Date(activeAttempt.serverTime).getTime() - Date.now()
      : 0;
    const expiresAtMs = new Date(activeAttempt.expiresAt).getTime();

    const timer = window.setInterval(() => {
      const next = Math.max(0, expiresAtMs - (Date.now() + offset));
      setRemainingMs(next);
      if (next <= 0) {
        window.clearInterval(timer);
        loadDashboard();
      }
    }, 1000);

    return () => window.clearInterval(timer);
  }, [activeAttempt, loadDashboard]);

  async function handleStartExam() {
    setError('');
    setStarting(true);
    try {
      const data = await startExam();
      navigate(`/exam/${data.attempt.id}`);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to start examination.'));
      setStarting(false);
    }
  }

  if (loading) {
    return <LoadingSpinner label="Loading student dashboard..." />;
  }

  const topicPerformance = analytics?.topicPerformance || [];
  const weaknesses = analytics?.weaknesses || [];
  const scoreHistory = analytics?.scoreHistory || [];

  return (
    <div className="space-y-8">
      {/* Header with quick summary pills */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Welcome back, {user?.name}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Track your topic mastery, review past assessments, and start timed examinations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="examly-card flex items-center gap-3 px-4 py-2.5">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Overall Avg
            </span>
            <span className="font-mono text-lg font-semibold text-indigo-600 tabular-nums">
              {stats.averagePercentage}%
            </span>
          </div>
          <div className="examly-card flex items-center gap-3 px-4 py-2.5">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Exams Taken
            </span>
            <span className="font-mono text-lg font-semibold text-slate-900 tabular-nums">
              {stats.totalAttempts}
            </span>
          </div>
          <Link to="/history" className="examly-btn-secondary py-2.5">
            View All History
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>

      <Alert variant="error" message={error} />

      {/* Horizontal Hero Exam Card */}
      {activeAttempt ? (
        <section className="examly-card relative overflow-hidden bg-gradient-to-r from-white to-indigo-50/50">
          <div className="absolute bottom-0 left-0 top-0 w-1.5 bg-indigo-600" />
          <div className="flex flex-col md:flex-row">
            <div className="flex flex-1 flex-col justify-center border-b border-slate-200 p-6 md:border-b-0 md:border-r md:p-8">
              <div className="mb-3 flex flex-wrap items-center gap-2.5">
                <span className="rounded-md bg-rose-50 px-2.5 py-1 text-xs font-semibold uppercase tracking-wide text-rose-600">
                  In Progress
                </span>
                <span className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600">
                  <BookOpen className="h-4 w-4 text-indigo-600" aria-hidden="true" />
                  Timed Assessment
                </span>
              </div>

              <h2 className="mb-2 text-2xl font-bold text-slate-900">
                You have an active examination session
              </h2>
              <p className="mb-5 max-w-xl text-sm text-slate-600">
                Answered {activeAttempt.answeredCount} of {activeAttempt.totalQuestions}{' '}
                questions. Your progress is automatically saved on the server until{' '}
                {formatDateTime(activeAttempt.expiresAt)}.
              </p>

              <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-slate-600 sm:text-sm">
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5">
                  <FileQuestion className="h-4 w-4 text-slate-400" aria-hidden="true" />
                  {activeAttempt.answeredCount}/{activeAttempt.totalQuestions} Answered
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5">
                  <Clock className="h-4 w-4 text-slate-400" aria-hidden="true" />
                  Expires {formatDateTime(activeAttempt.expiresAt)}
                </span>
              </div>
            </div>

            <div className="flex min-w-[270px] flex-col items-center justify-center bg-white p-6 md:p-8">
              <span className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                Time Remaining
              </span>
              <div className="mb-5 font-mono text-4xl font-bold tracking-tight text-indigo-600 tabular-nums">
                {formatCountdown(remainingMs ?? 0)}
              </div>
              <button
                type="button"
                onClick={() => navigate(`/exam/${activeAttempt.id}`)}
                className="examly-btn-primary w-full py-3"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Resume Examination
              </button>
            </div>
          </div>
        </section>
      ) : (
        <section className="examly-card relative overflow-hidden bg-gradient-to-r from-white to-indigo-50/40">
          <div className="absolute bottom-0 left-0 top-0 w-1.5 bg-indigo-600" />
          <div className="flex flex-col md:flex-row">
            <div className="flex flex-1 flex-col justify-center border-b border-slate-200 p-6 md:border-b-0 md:border-r md:p-8">
              <div className="mb-3 flex flex-wrap items-center gap-2.5">
                <span className="rounded-md bg-indigo-50 px-2.5 py-1 text-xs font-semibold uppercase tracking-wide text-indigo-700">
                  Ready to Start
                </span>
                <span className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600">
                  <BookOpen className="h-4 w-4 text-indigo-600" aria-hidden="true" />
                  General &amp; Subject Assessment
                </span>
              </div>

              <h2 className="mb-2 text-2xl font-bold text-slate-900">
                Timed Multiple-Choice Examination
              </h2>
              <p className="mb-5 max-w-xl text-sm leading-relaxed text-slate-600">
                10 randomized active questions drawn from the verified question bank.
                Answers save automatically and results include full explanations.
              </p>

              <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-slate-600 sm:text-sm">
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5">
                  <Clock className="h-4 w-4 text-slate-400" aria-hidden="true" />
                  10 Minutes
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5">
                  <FileQuestion className="h-4 w-4 text-slate-400" aria-hidden="true" />
                  10 Questions
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" aria-hidden="true" />
                  Instant Review
                </span>
              </div>
            </div>

            <div className="flex min-w-[270px] flex-col items-center justify-center bg-white p-6 md:p-8">
              <span className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                Exam Duration
              </span>
              <div className="mb-5 font-mono text-4xl font-bold tracking-tight text-slate-900 tabular-nums">
                10<span className="text-slate-300">:</span>
                <span className="text-indigo-600">00</span>
              </div>
              <button
                type="button"
                onClick={handleStartExam}
                disabled={starting}
                className="examly-btn-primary w-full py-3"
              >
                <Play className="h-4 w-4" aria-hidden="true" />
                {starting ? 'Preparing Exam...' : 'Start Examination'}
              </button>
            </div>
          </div>
        </section>
      )}

      {/* 3-Card KPI Grid */}
      <section className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <StatCard
          label="Exams Completed"
          value={stats.totalAttempts}
          hint={
            analytics?.completion
              ? `${analytics.completion.completionRate}% completion rate`
              : 'Submitted assessments'
          }
          icon={CheckCircle2}
          accent="indigo"
        />
        <StatCard
          label="Average Score"
          value={`${stats.averagePercentage}%`}
          hint={`${stats.averageScore} / 10 average points`}
          icon={Percent}
          accent="slate"
        />
        <StatCard
          label="Best Score"
          value={`${stats.bestPercentage}%`}
          hint={
            stats.lastAttemptAt
              ? `Best ${stats.bestScore}/10 • Last ${formatDateTime(stats.lastAttemptAt)}`
              : 'Take your first assessment'
          }
          icon={Award}
          accent="amber"
        />
      </section>

      {/* Main Content Split */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left Column: Subject Mastery & Recent Attempts */}
        <div className="space-y-8 lg:col-span-8">
          <section>
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-slate-900">
                Subject Mastery
              </h3>
              <Link
                to="/history"
                className="text-sm font-medium text-indigo-600 hover:text-indigo-700"
              >
                Detailed History
              </Link>
            </div>

            {topicPerformance.length === 0 ? (
              <div className="examly-card p-6 text-center">
                <p className="text-sm font-medium text-slate-700">
                  Complete your first examination to unlock topic mastery rings.
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Performance is computed automatically across categories from your submitted attempts.
                </p>
              </div>
            ) : (
              <div className="examly-card grid grid-cols-2 gap-6 p-6 sm:grid-cols-4">
                {topicPerformance.slice(0, 4).map((topic) => (
                  <ProgressRing
                    key={topic.category}
                    percentage={topic.accuracyPercentage}
                    label={topic.category}
                  />
                ))}
              </div>
            )}
          </section>

          <section className="examly-card overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <h3 className="text-base font-semibold text-slate-900">
                Recent Attempts
              </h3>
              <Link
                to="/history"
                className="text-sm font-medium text-indigo-600 hover:text-indigo-700"
              >
                See all
              </Link>
            </div>

            {recentAttempts.length === 0 ? (
              <div className="px-6 py-12 text-center">
                <p className="text-sm font-medium text-slate-700">
                  No examination attempts yet.
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  Click &ldquo;Start Examination&rdquo; above to begin your first timed test.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto custom-scrollbar">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-6 py-3">Date</th>
                      <th className="px-6 py-3">Status</th>
                      <th className="px-6 py-3">Score</th>
                      <th className="px-6 py-3">Time Taken</th>
                      <th className="px-6 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {recentAttempts.map((attempt) => (
                      <tr key={attempt.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="px-6 py-4 text-slate-700 whitespace-nowrap">
                          {formatDateTime(attempt.submittedAt || attempt.startedAt)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <StatusBadge
                            variant={attempt.status === 'submitted' ? 'completed' : 'in_progress'}
                            label={attempt.status === 'submitted' ? 'Submitted' : 'In Progress'}
                            dot
                          />
                        </td>
                        <td className="px-6 py-4 font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                          {attempt.status === 'submitted'
                            ? `${attempt.score}/${attempt.totalQuestions} (${attempt.percentage}%)`
                            : '—'}
                        </td>
                        <td className="px-6 py-4 font-mono text-slate-600 tabular-nums whitespace-nowrap">
                          {attempt.status === 'submitted'
                            ? formatDuration(attempt.timeTakenSeconds)
                            : '—'}
                        </td>
                        <td className="px-6 py-4 text-right whitespace-nowrap">
                          {attempt.status === 'submitted' ? (
                            <Link
                              to={`/exam/${attempt.id}/result`}
                              className="font-medium text-indigo-600 hover:text-indigo-700"
                            >
                              View Result
                            </Link>
                          ) : (
                            <Link
                              to={`/exam/${attempt.id}`}
                              className="font-medium text-amber-600 hover:text-amber-700"
                            >
                              Resume
                            </Link>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>

        {/* Right Column: Needs Focus & Score Progression */}
        <div className="space-y-8 lg:col-span-4">
          <section>
            <h3 className="mb-4 text-lg font-semibold text-slate-900">
              Needs Focus
            </h3>
            {weaknesses.length > 0 ? (
              <div className="examly-card border-l-4 border-l-amber-500 p-5 space-y-4">
                <div className="flex items-start gap-3">
                  <div className="rounded-lg bg-amber-50 p-2 text-amber-600">
                    <AlertCircle className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-slate-900">
                      Topics Below 60% Accuracy
                    </h4>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Review past explanations and retake an exam to raise mastery.
                    </p>
                  </div>
                </div>

                <div className="space-y-2.5">
                  {weaknesses.map((item) => (
                    <div
                      key={item.category}
                      className="flex items-center justify-between rounded-lg border border-amber-100 bg-amber-50/70 px-3 py-2.5"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <Target className="h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
                        <span className="truncate text-xs font-medium text-slate-900">
                          {item.category}
                        </span>
                      </div>
                      <span className="font-mono text-xs font-semibold text-amber-700">
                        {item.accuracyPercentage}%
                      </span>
                    </div>
                  ))}
                </div>

                <Link to="/history" className="examly-btn-secondary w-full py-2 text-xs">
                  Review Past Explanations
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            ) : (
              <div className="examly-card p-5">
                <div className="flex items-start gap-3">
                  <div className="rounded-lg bg-emerald-50 p-2 text-emerald-600">
                    <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-slate-900">
                      {stats.totalAttempts > 0
                        ? 'Strong Overall Balance'
                        : 'Ready for Baseline Assessment'}
                    </h4>
                    <p className="mt-1 text-xs leading-relaxed text-slate-500">
                      {stats.totalAttempts > 0
                        ? 'None of your evaluated topics are currently below the 60% focus threshold.'
                        : 'Start a timed examination to generate personalized topic recommendations.'}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </section>

          <section>
            <h3 className="mb-4 text-lg font-semibold text-slate-900">
              Recent Score Trend
            </h3>
            <div className="examly-card p-5">
              {scoreHistory.length === 0 ? (
                <p className="py-8 text-center text-xs text-slate-500">
                  Score bars will appear here after your first submitted exam.
                </p>
              ) : (
                <>
                  <div className="flex h-36 items-end justify-between gap-2 border-b border-slate-100 pb-2">
                    {scoreHistory.slice(-6).map((item, idx) => (
                      <div
                        key={item.attemptId}
                        className="group relative flex h-full flex-1 items-end justify-center rounded-t bg-slate-100"
                      >
                        <div
                          className={`w-full rounded-t transition-all ${
                            item.percentage >= 80
                              ? 'bg-emerald-500'
                              : item.percentage >= 60
                                ? 'bg-indigo-600'
                                : 'bg-amber-500'
                          }`}
                          style={{ height: `${Math.max(8, item.percentage)}%` }}
                          title={`Attempt ${idx + 1}: ${item.percentage}%`}
                        />
                      </div>
                    ))}
                  </div>
                  <div className="mt-2 flex justify-between gap-2 text-[11px] font-mono text-slate-500">
                    {scoreHistory.slice(-6).map((item, idx) => (
                      <span key={item.attemptId} className="flex-1 text-center">
                        {item.percentage}%
                      </span>
                    ))}
                  </div>
                </>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
