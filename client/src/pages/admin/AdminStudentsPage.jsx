import { useCallback, useEffect, useState } from 'react';
import { Search, Users } from 'lucide-react';
import Alert from '../../components/Alert.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import Pagination from '../../components/Pagination.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { getApiErrorMessage } from '../../services/api.js';
import { fetchAdminStudents } from '../../services/adminService.js';
import { formatDateTime } from '../../utils/formatters.js';

export default function AdminStudentsPage() {
  const [students, setStudents] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  });
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadStudents = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchAdminStudents({
        page,
        limit: 20,
        search: search.trim() || undefined,
      });
      setStudents(data.students || []);
      if (data.pagination) {
        setPagination(data.pagination);
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load students.'));
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    loadStudents();
  }, [loadStudents]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Students
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Registered student roster, examination participation, and score averages ({pagination.total} students).
          </p>
        </div>
      </div>

      <Alert variant="error" message={error} />

      <div className="examly-card p-4">
        <div className="relative max-w-md">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search students by name or email..."
            aria-label="Search students"
            className="examly-input py-2 pl-10"
          />
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading student roster..." />
      ) : students.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No students found"
          description={
            search
              ? 'No registered students match your search query.'
              : 'Registered student accounts will appear here once students sign up.'
          }
        />
      ) : (
        <div className="examly-card overflow-hidden">
          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full whitespace-nowrap text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-6 py-3">Student</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3 text-center">Submitted</th>
                  <th className="px-6 py-3 text-right">Avg Score</th>
                  <th className="px-6 py-3 text-right">Best Score</th>
                  <th className="px-6 py-3">Last Activity</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {students.map((student) => (
                  <tr key={student.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-6 py-4">
                      <p className="font-semibold text-slate-900">{student.name}</p>
                      <p className="text-xs text-slate-500">{student.email}</p>
                    </td>
                    <td className="px-6 py-4">
                      {student.inProgressAttempts > 0 ? (
                        <StatusBadge variant="in_progress" label="Exam Active" dot />
                      ) : student.submittedAttempts > 0 ? (
                        <StatusBadge variant="completed" label="Evaluated" />
                      ) : (
                        <StatusBadge variant="neutral" label="Registered" />
                      )}
                    </td>
                    <td className="px-6 py-4 text-center font-mono font-medium text-slate-700 tabular-nums">
                      {student.submittedAttempts}
                    </td>
                    <td className="px-6 py-4 text-right font-mono font-semibold text-slate-900 tabular-nums">
                      {student.submittedAttempts > 0 ? `${student.averageScore} / 10` : '—'}
                    </td>
                    <td className="px-6 py-4 text-right font-mono font-semibold text-indigo-600 tabular-nums">
                      {student.submittedAttempts > 0 ? `${student.bestScore} / 10` : '—'}
                    </td>
                    <td className="px-6 py-4 text-slate-600">
                      {student.lastAttemptAt
                        ? formatDateTime(student.lastAttemptAt)
                        : `Joined ${formatDateTime(student.createdAt)}`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Pagination pagination={pagination} onPageChange={setPage} />
        </div>
      )}
    </div>
  );
}
