import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  BarChart3,
  Database,
  FileCheck2,
  PlusCircle,
  ShieldAlert,
  Target,
  Users,
} from 'lucide-react';
import Alert from '../../components/Alert.jsx';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import Pagination from '../../components/Pagination.jsx';
import StatCard from '../../components/StatCard.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { getApiErrorMessage } from '../../services/api.js';
import {
  fetchAdminAnalyticsOverview,
  fetchAdminAttemptAnalytics,
} from '../../services/adminService.js';
import { formatDateTime, formatDuration } from '../../utils/formatters.js';

export default function AdminDashboardPage() {
  const [overviewData, setOverviewData] = useState(null);
  const [attemptsData, setAttemptsData] = useState({
    attempts: [],
    dailyTrend: [],
    pagination: { page: 1, limit: 8, total: 0, totalPages: 1 },
  });
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [tableLoading, setTableLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function loadInitial() {
      setLoading(true);
      setError('');
      try {
        const [overview, attempts] = await Promise.all([
          fetchAdminAnalyticsOverview(),
          fetchAdminAttemptAnalytics({ page: 1, limit: 8, status: 'all' }),
        ]);
        if (!active) return;
        setOverviewData(overview);
        setAttemptsData(attempts);
      } catch (err) {
        if (active) {
          setError(getApiErrorMessage(err, 'Failed to load admin overview.'));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }
    loadInitial();
    return () => {
      active = false;
    };
  }, []);

  const loadAttemptsPage = useCallback(async (nextPage, nextStatus) => {
    setTableLoading(true);
    try {
      const data = await fetchAdminAttemptAnalytics({
        page: nextPage,
        limit: 8,
        status: nextStatus,
      });
      setAttemptsData(data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to filter recent attempts.'));
    } finally {
      setTableLoading(false);
    }
  }, []);

  function handleStatusChange(nextStatus) {
    setStatusFilter(nextStatus);
    setPage(1);
    loadAttemptsPage(1, nextStatus);
  }

  function handlePageChange(nextPage) {
    setPage(nextPage);
    loadAttemptsPage(nextPage, statusFilter);
  }

  if (loading) {
    return <LoadingSpinner label="Loading admin dashboard..." />;
  }

  const overview = overviewData?.overview || {};
  const scoreDistribution = overviewData?.scoreDistribution || [];
  const maxBandCount = Math.max(1, ...scoreDistribution.map((b) => b.count));

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Admin Overview
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage examinations, inspect live attempt activity, and monitor institutional performance.
          </p>
        </div>

        <Link to="/admin/questions" className="examly-btn-primary self-start">
          Manage Question Bank
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      <Alert variant="error" message={error} />

      {/* 4-Card KPI Grid */}
      <section className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Students"
          value={overview.totalStudents ?? 0}
          hint="Registered student accounts"
          icon={Users}
          accent="indigo"
        />
        <StatCard
          label="Active Questions"
          value={overview.activeQuestions ?? 0}
          hint={`${overview.totalQuestions ?? 0} total in question bank`}
          icon={Database}
          accent="slate"
        />
        <StatCard
          label="Submitted Attempts"
          value={overview.totalSubmittedAttempts ?? 0}
          hint={`${overview.totalInProgressAttempts ?? 0} active in progress`}
          icon={Activity}
          accent="emerald"
          live={(overview.totalInProgressAttempts ?? 0) > 0}
        />
        <StatCard
          label="Avg Performance"
          value={`${overview.averagePercentage ?? 0}%`}
          hint={`${overview.averageScore ?? 0} / 10 avg • ${overview.completionRate ?? 0}% completion`}
          icon={Target}
          accent="amber"
        />
      </section>

      {/* Main Two-Column Layout */}
      <div className="grid grid-cols-1 gap-8 xl:grid-cols-3">
        {/* Left/Main Column: Recent Examinations Table */}
        <div className="space-y-4 xl:col-span-2">
          <div className="flex items-end justify-between">
            <h2 className="text-lg font-semibold text-slate-900">
              Recent Examinations
            </h2>
            <Link
              to="/admin/analytics"
              className="text-sm font-medium text-indigo-600 hover:text-indigo-700"
            >
              View full analytics
            </Link>
          </div>

          <div className="examly-card overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/50 px-5 py-3.5">
              <div className="flex items-center gap-2">
                <label htmlFor="admin-attempt-status" className="sr-only">
                  Filter by attempt status
                </label>
                <select
                  id="admin-attempt-status"
                  value={statusFilter}
                  onChange={(e) => handleStatusChange(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                >
                  <option value="all">All Statuses</option>
                  <option value="submitted">Submitted</option>
                  <option value="in_progress">In Progress</option>
                </select>
              </div>
              <span className="text-xs font-medium text-slate-500 tabular-nums">
                {attemptsData.pagination?.total || 0} total attempts
              </span>
            </div>

            {tableLoading ? (
              <LoadingSpinner label="Updating attempts..." />
            ) : attemptsData.attempts.length === 0 ? (
              <div className="px-6 py-14 text-center text-sm text-slate-500">
                No examination attempts match the selected status.
              </div>
            ) : (
              <div className="overflow-x-auto custom-scrollbar">
                <table className="w-full whitespace-nowrap text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      <th className="px-6 py-3">Student</th>
                      <th className="px-6 py-3">Status</th>
                      <th className="px-6 py-3 text-right">Score</th>
                      <th className="px-6 py-3 text-right">Duration</th>
                      <th className="px-6 py-3">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {attemptsData.attempts.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="px-6 py-4">
                          <span className="font-medium text-slate-900">
                            {item.studentName}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <StatusBadge
                            variant={item.status === 'submitted' ? 'completed' : 'in_progress'}
                            label={item.status === 'submitted' ? 'Submitted' : 'In Progress'}
                            dot
                          />
                        </td>
                        <td className="px-6 py-4 text-right font-mono font-semibold text-slate-900 tabular-nums">
                          {item.status === 'submitted'
                            ? `${item.score}/${item.totalQuestions} (${item.percentage}%)`
                            : '—'}
                        </td>
                        <td className="px-6 py-4 text-right font-mono text-slate-600 tabular-nums">
                          {item.status === 'submitted'
                            ? formatDuration(item.timeTakenSeconds)
                            : '—'}
                        </td>
                        <td className="px-6 py-4 text-slate-600">
                          {formatDateTime(item.submittedAt || item.startedAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <Pagination
              pagination={attemptsData.pagination}
              onPageChange={handlePageChange}
            />
          </div>
        </div>

        {/* Right Column: Quick Actions & Score Distribution */}
        <div className="space-y-6 xl:col-span-1">
          <div className="examly-card p-6">
            <h3 className="mb-4 text-xs font-semibold uppercase tracking-wider text-slate-900">
              Quick Actions
            </h3>
            <div className="space-y-3">
              <Link to="/admin/questions" className="examly-btn-primary w-full">
                <PlusCircle className="h-4 w-4" aria-hidden="true" />
                Manage Question Bank
              </Link>
              <Link to="/admin/students" className="examly-btn-secondary w-full">
                <Users className="h-4 w-4 text-slate-500" aria-hidden="true" />
                View Students Roster
              </Link>
              <Link to="/admin/analytics" className="examly-btn-secondary w-full">
                <BarChart3 className="h-4 w-4 text-slate-500" aria-hidden="true" />
                Category &amp; Score Analytics
              </Link>
              <Link to="/admin/audit-logs" className="examly-btn-secondary w-full">
                <ShieldAlert className="h-4 w-4 text-slate-500" aria-hidden="true" />
                Inspect Audit Logs
              </Link>
            </div>
          </div>

          <div className="examly-card p-6">
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
                Score Distribution
              </h3>
              <FileCheck2 className="h-4 w-4 text-indigo-600" aria-hidden="true" />
            </div>

            {overview.totalSubmittedAttempts === 0 ? (
              <p className="py-8 text-center text-xs text-slate-500">
                Score distribution bands will populate after students submit attempts.
              </p>
            ) : (
              <>
                <div className="flex h-40 items-end justify-between gap-3 border-b border-slate-200 pb-2">
                  {scoreDistribution.map((band) => {
                    const heightPct = Math.round((band.count / maxBandCount) * 100);
                    return (
                      <div
                        key={band.band}
                        className="group relative flex h-full flex-1 flex-col items-center justify-end"
                      >
                        <span className="mb-1 font-mono text-[11px] font-semibold text-slate-600">
                          {band.count}
                        </span>
                        <div
                          className="w-full max-w-[38px] rounded-t-md bg-indigo-600/85 transition-all group-hover:bg-indigo-600"
                          style={{ height: `${band.count > 0 ? Math.max(12, heightPct) : 4}%` }}
                        />
                      </div>
                    );
                  })}
                </div>
                <div className="mt-2.5 flex justify-between gap-2 text-[11px] font-medium text-slate-500">
                  {scoreDistribution.map((band) => (
                    <span key={band.band} className="flex-1 text-center">
                      {band.band}
                    </span>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
