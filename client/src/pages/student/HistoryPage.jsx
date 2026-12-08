import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, History } from 'lucide-react';
import Alert from '../../components/Alert.jsx';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import { getApiErrorMessage } from '../../services/api.js';
import { fetchAttemptHistory } from '../../services/examService.js';
import { formatDateTime, formatDuration } from '../../utils/formatters.js';

export default function HistoryPage() {
  const [attempts, setAttempts] = useState([]);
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
      const data = await fetchAttemptHistory({ page, limit: 10 });
      setAttempts(data.attempts || []);
      setPagination(data.pagination);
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
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Attempt History
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Review your past examination scores, timings, and detailed answer keys.
          </p>
        </div>
        <Link
          to="/dashboard"
          className="inline-flex items-center self-start rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
        >
          Back to Dashboard
        </Link>
      </div>

      <Alert variant="error" message={error} />

      {loading ? (
        <LoadingSpinner label="Loading attempt history..." />
      ) : attempts.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center shadow-sm">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
            <History className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="text-lg font-semibold text-slate-900">
            No examination history found
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600">
            Once you start and submit an examination, your scores and question-by-question
            explanations will appear here.
          </p>
          <Link
            to="/dashboard"
            className="mt-6 inline-flex items-center rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Go to Dashboard
          </Link>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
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
                        ? `${attempt.correctCount} / ${attempt.wrongCount} / ${attempt.unansweredCount}`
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
                          Resume Exam
                        </Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between border-t border-slate-200 px-6 py-4">
            <p className="text-xs text-slate-500">
              Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={pagination.page <= 1}
                onClick={() => loadHistory(pagination.page - 1)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                Previous
              </button>
              <button
                type="button"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => loadHistory(pagination.page + 1)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                Next
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
