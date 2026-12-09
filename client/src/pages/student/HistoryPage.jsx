import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, CheckCircle2, History, TrendingUp } from 'lucide-react';
import Alert from '../../components/Alert.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import Pagination from '../../components/Pagination.jsx';
import StatCard from '../../components/StatCard.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { getApiErrorMessage } from '../../services/api.js';
import {
  fetchAttemptHistory,
  fetchStudentAnalytics,
} from '../../services/examService.js';
import { formatDateTime, formatDuration } from '../../utils/formatters.js';

export default function HistoryPage() {
  const [attempts, setAttempts] = useState([]);
  const [stats, setStats] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadHistory = useCallback(async (page) => {
    setLoading(true);
    setError('');
    try {
      const [historyRes, analyticsRes] = await Promise.all([
        fetchAttemptHistory({ page, limit: 10 }),
        page === 1 ? fetchStudentAnalytics().catch(() => null) : Promise.resolve(null),
      ]);
      setAttempts(historyRes.attempts || []);
      setPagination(historyRes.pagination);
      if (historyRes.stats) setStats(historyRes.stats);
      if (analyticsRes) setAnalytics(analyticsRes);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load attempt history.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHistory(1);
  }, [loadHistory]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Attempt History
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Review your past examination scores, timings, and detailed answer keys.
          </p>
        </div>
        <Link to="/dashboard" className="examly-btn-primary self-start">
          Back to Dashboard
        </Link>
      </div>

      <Alert variant="error" message={error} />

      {stats && stats.totalAttempts > 0 ? (
        <section className="grid gap-4 sm:grid-cols-3">
          <StatCard
            label="Completed Exams"
            value={stats.totalAttempts}
            hint={
              analytics?.completion
                ? `${analytics.completion.completionRate}% completion rate`
                : 'Submitted attempts'
            }
            icon={CheckCircle2}
            accent="indigo"
          />
          <StatCard
            label="Average Score"
            value={`${stats.averagePercentage}%`}
            hint={`${stats.averageScore} / 10 average points`}
            icon={TrendingUp}
            accent="emerald"
          />
          <StatCard
            label="Best Performance"
            value={`${stats.bestPercentage}%`}
            hint={`${stats.bestScore} / 10 peak score`}
            icon={Award}
            accent="amber"
          />
        </section>
      ) : null}

      {loading ? (
        <LoadingSpinner label="Loading attempt history..." />
      ) : attempts.length === 0 ? (
        <EmptyState
          icon={History}
          title="No examination history found"
          description="Once you start and submit an examination, your scores and question-by-question explanations will appear here."
          action={
            <Link to="/dashboard" className="examly-btn-primary">
              Go to Dashboard
            </Link>
          }
        />
      ) : (
        <div className="examly-card overflow-hidden">
          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full whitespace-nowrap text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-6 py-3">Attempt Date</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3">Score</th>
                  <th className="px-6 py-3">Correct / Wrong / Blank</th>
                  <th className="px-6 py-3">Time Taken</th>
                  <th className="px-6 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {attempts.map((attempt) => (
                  <tr key={attempt.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-6 py-4 text-slate-700">
                      {formatDateTime(attempt.submittedAt || attempt.startedAt)}
                    </td>
                    <td className="px-6 py-4">
                      <StatusBadge
                        variant={attempt.status === 'submitted' ? 'completed' : 'in_progress'}
                        label={attempt.status === 'submitted' ? 'Submitted' : 'In Progress'}
                        dot
                      />
                    </td>
                    <td className="px-6 py-4 font-mono font-semibold text-slate-900 tabular-nums">
                      {attempt.status === 'submitted'
                        ? `${attempt.score} / ${attempt.totalQuestions} (${attempt.percentage}%)`
                        : '—'}
                    </td>
                    <td className="px-6 py-4 font-mono text-slate-600 tabular-nums">
                      {attempt.status === 'submitted'
                        ? `${attempt.correctCount} / ${attempt.wrongCount} / ${attempt.unansweredCount}`
                        : '—'}
                    </td>
                    <td className="px-6 py-4 font-mono text-slate-600 tabular-nums">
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
                          className="font-medium text-amber-600 hover:text-amber-700"
                        >
                          Resume Exam
                        </Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Pagination pagination={pagination} onPageChange={loadHistory} />
        </div>
      )}
    </div>
  );
}
