import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BookOpenCheck,
  FileCheck2,
  Users,
} from 'lucide-react';
import Alert from '../../components/Alert.jsx';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import StatCard from '../../components/StatCard.jsx';
import { getApiErrorMessage } from '../../services/api.js';
import { fetchAdminDashboard } from '../../services/adminService.js';
import { formatDateTime, formatDuration } from '../../utils/formatters.js';

export default function AdminDashboardPage() {
  const [stats, setStats] = useState(null);
  const [recentAttempts, setRecentAttempts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      setLoading(true);
      setError('');
      try {
        const data = await fetchAdminDashboard();
        if (active) {
          setStats(data.stats);
          setRecentAttempts(data.recentAttempts || []);
        }
      } catch (err) {
        if (active) {
          setError(getApiErrorMessage(err, 'Failed to load admin dashboard.'));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadDashboard();
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return <LoadingSpinner label="Loading admin dashboard..." />;
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Admin Overview
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Platform metrics, examination activity, and question bank management.
          </p>
        </div>
        <Link
          to="/admin/questions"
          className="inline-flex items-center gap-2 self-start rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
        >
          Manage Question Bank
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      <Alert variant="error" message={error} />

      {stats ? (
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Total Students"
            value={stats.totalStudents}
            hint="Registered student accounts"
            icon={Users}
            accent="indigo"
          />
          <StatCard
            label="Total Questions"
            value={stats.totalQuestions}
            hint={`${stats.activeQuestions} active in exam pool`}
            icon={BookOpenCheck}
            accent="violet"
          />
          <StatCard
            label="Submitted Attempts"
            value={stats.totalSubmittedAttempts}
            hint="Completed examinations"
            icon={FileCheck2}
            accent="emerald"
          />
          <StatCard
            label="Average Score"
            value={`${stats.averageScore} / 10`}
            hint={`${stats.averagePercentage}% platform average`}
            icon={Award}
            accent="amber"
          />
        </section>
      ) : null}

      <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 className="text-base font-semibold text-slate-900">
            Recent Student Submissions
          </h2>
          <span className="text-xs font-medium text-slate-500">
            Latest {recentAttempts.length} submitted
          </span>
        </div>

        {recentAttempts.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-slate-500">
            No submitted examinations yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-6 py-3">Student</th>
                  <th className="px-6 py-3">Score</th>
                  <th className="px-6 py-3">Time Taken</th>
                  <th className="px-6 py-3">Submitted At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {recentAttempts.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-4">
                      <p className="font-medium text-slate-900">
                        {item.studentName}
                      </p>
                      <p className="text-xs text-slate-500">
                        {item.studentEmail}
                      </p>
                    </td>
                    <td className="px-6 py-4 font-semibold text-slate-900 tabular-nums">
                      {item.score} / {item.totalQuestions} ({item.percentage}%)
                    </td>
                    <td className="px-6 py-4 text-slate-600 tabular-nums">
                      {formatDuration(item.timeTakenSeconds)}
                    </td>
                    <td className="px-6 py-4 text-slate-600">
                      {formatDateTime(item.submittedAt)}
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
