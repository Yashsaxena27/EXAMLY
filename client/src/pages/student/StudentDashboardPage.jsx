import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BarChart3,
  Clock,
  FileCheck2,
  Play,
  RotateCcw,
} from 'lucide-react';
import Alert from '../../components/Alert.jsx';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import StatCard from '../../components/StatCard.jsx';
import { useAuth } from '../../hooks/useAuth.js';
import { getApiErrorMessage } from '../../services/api.js';
import {
  fetchActiveExam,
  fetchAttemptHistory,
  startExam,
} from '../../services/examService.js';
import { formatDateTime, formatDuration } from '../../utils/formatters.js';

export default function StudentDashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [activeAttempt, setActiveAttempt] = useState(null);
  const [recentAttempts, setRecentAttempts] = useState([]);
  const [stats, setStats] = useState({
    totalAttempts: 0,
    bestScore: 0,
    bestPercentage: 0,
    averageScore: 0,
    averagePercentage: 0,
    lastAttemptAt: null,
  });
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setError('');
    try {
      const [activeData, historyData] = await Promise.all([
        fetchActiveExam(),
        fetchAttemptHistory({ page: 1, limit: 5 }),
      ]);
      setActiveAttempt(activeData.activeAttempt || null);
      setRecentAttempts(historyData.attempts || []);
      if (historyData.stats) {
        setStats(historyData.stats);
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

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Welcome back, {user?.name}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Track your assessment performance and launch timed examinations.
          </p>
        </div>
        <Link
          to="/history"
          className="inline-flex items-center gap-1.5 self-start rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50"
        >
          View all history
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      <Alert variant="error" message={error} />

      {activeAttempt ? (
        <section className="rounded-2xl border border-violet-200 bg-gradient-to-r from-indigo-600 to-violet-600 p-6 text-white shadow-sm sm:p-8">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-wide">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                Examination in Progress
              </span>
              <h2 className="text-xl font-bold">
                You have an active examination session
              </h2>
              <p className="text-sm text-indigo-100">
                Answered {activeAttempt.answeredCount} of{' '}
                {activeAttempt.totalQuestions} questions. Expires at{' '}
                {formatDateTime(activeAttempt.expiresAt)}.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate(`/exam/${activeAttempt.id}`)}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-indigo-700 shadow-sm hover:bg-indigo-50"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Resume Examination
            </button>
          </div>
        </section>
      ) : (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
            <div className="space-y-2">
              <span className="inline-flex items-center rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                Available Examination
              </span>
              <h2 className="text-xl font-bold text-slate-900">
                Full-Stack Engineering Assessment
              </h2>
              <p className="max-w-2xl text-sm text-slate-600">
                10 randomized multiple-choice questions covering JavaScript,
                React, Node.js, Express, MongoDB, and REST APIs. Server-enforced
                10-minute timer.
              </p>
            </div>
            <button
              type="button"
              onClick={handleStartExam}
              disabled={starting}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700 disabled:opacity-60"
            >
              <Play className="h-4 w-4" aria-hidden="true" />
              {starting ? 'Preparing Exam...' : 'Start Examination'}
            </button>
          </div>
        </section>
      )}

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Attempts"
          value={stats.totalAttempts}
          hint="Completed assessments"
          icon={FileCheck2}
          accent="indigo"
        />
        <StatCard
          label="Best Score"
          value={`${stats.bestScore} / 10`}
          hint={`${stats.bestPercentage}% peak score`}
          icon={Award}
          accent="emerald"
        />
        <StatCard
          label="Average Score"
          value={`${stats.averageScore} / 10`}
          hint={`${stats.averagePercentage}% overall average`}
          icon={BarChart3}
          accent="violet"
        />
        <StatCard
          label="Last Activity"
          value={stats.lastAttemptAt ? formatDateTime(stats.lastAttemptAt) : 'No attempts'}
          hint={stats.lastAttemptAt ? 'Most recent submission' : 'Start your first exam'}
          icon={Clock}
          accent="amber"
        />
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 className="text-base font-semibold text-slate-900">
            Recent Attempts
          </h2>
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
              Click &ldquo;Start Examination&rdquo; above to take your first timed test.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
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
                  <tr key={attempt.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-4 text-slate-700">
                      {formatDateTime(attempt.submittedAt || attempt.startedAt)}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          attempt.status === 'submitted'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {attempt.status === 'submitted' ? 'Submitted' : 'In Progress'}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-semibold text-slate-900 tabular-nums">
                      {attempt.status === 'submitted'
                        ? `${attempt.score} / ${attempt.totalQuestions} (${attempt.percentage}%)`
                        : '—'}
                    </td>
                    <td className="px-6 py-4 text-slate-600 tabular-nums">
                      {attempt.status === 'submitted'
                        ? formatDuration(attempt.timeTakenSeconds)
                        : '—'}
                    </td>
                    <td className="px-6 py-4 text-right">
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
                          className="font-medium text-violet-600 hover:text-violet-700"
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
  );
}
