import { useCallback, useEffect, useState } from 'react';
import { Search, ShieldAlert } from 'lucide-react';
import Alert from '../../components/Alert.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import Pagination from '../../components/Pagination.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { getApiErrorMessage } from '../../services/api.js';
import { fetchAdminAuditLogs } from '../../services/adminService.js';
import { formatDateTime } from '../../utils/formatters.js';

const EVENT_TYPES = [
  'USER_REGISTERED',
  'LOGIN_SUCCESS',
  'LOGIN_FAILURE',
  'LOGOUT',
  'ADMIN_QUESTION_CREATED',
  'ADMIN_QUESTION_UPDATED',
  'ADMIN_QUESTION_DELETED',
  'EXAM_STARTED',
  'EXAM_SUBMITTED',
  'EXAM_AUTO_SUBMITTED',
  'ACCESS_DENIED',
  'SECURITY_VALIDATION_FAILURE',
];

export default function AdminAuditLogsPage() {
  const [logs, setLogs] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 25,
    total: 0,
    totalPages: 1,
  });
  const [eventType, setEventType] = useState('all');
  const [outcome, setOutcome] = useState('all');
  const [actionSearch, setActionSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchAdminAuditLogs({
        page,
        limit: 25,
        eventType: eventType !== 'all' ? eventType : undefined,
        outcome: outcome !== 'all' ? outcome : undefined,
        action: actionSearch.trim() || undefined,
      });
      setLogs(data.logs || []);
      if (data.pagination) {
        setPagination(data.pagination);
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load audit logs.'));
    } finally {
      setLoading(false);
    }
  }, [page, eventType, outcome, actionSearch]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Security Audit Logs
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Append-only record of authentication, exam lifecycle, admin changes, and access denials ({pagination.total} events).
        </p>
      </div>

      <Alert variant="error" message={error} />

      <div className="examly-card flex flex-col gap-3 p-4 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={actionSearch}
            onChange={(e) => {
              setActionSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Filter by action (e.g. exam.submit, auth.login)..."
            aria-label="Filter by action"
            className="examly-input py-2 pl-10"
          />
        </div>

        <select
          value={eventType}
          onChange={(e) => {
            setEventType(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by event type"
          className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none"
        >
          <option value="all">All event types</option>
          {EVENT_TYPES.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </select>

        <select
          value={outcome}
          onChange={(e) => {
            setOutcome(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by outcome"
          className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none"
        >
          <option value="all">All outcomes</option>
          <option value="success">Success</option>
          <option value="failure">Failure</option>
          <option value="denied">Denied</option>
        </select>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading audit trail..." />
      ) : logs.length === 0 ? (
        <EmptyState
          icon={ShieldAlert}
          title="No audit events match your filters"
          description="Try clearing your event type, outcome, or action filter."
        />
      ) : (
        <div className="examly-card overflow-hidden">
          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full whitespace-nowrap text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-6 py-3">Timestamp</th>
                  <th className="px-6 py-3">Event Type</th>
                  <th className="px-6 py-3">Outcome</th>
                  <th className="px-6 py-3">Actor</th>
                  <th className="px-6 py-3">Action / Resource</th>
                  <th className="px-6 py-3">Request ID</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {logs.map((entry) => (
                  <tr key={entry.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-6 py-3.5 text-xs text-slate-600">
                      {formatDateTime(entry.timestamp)}
                    </td>
                    <td className="px-6 py-3.5">
                      <span className="font-mono text-xs font-semibold text-slate-900">
                        {entry.eventType}
                      </span>
                    </td>
                    <td className="px-6 py-3.5">
                      <StatusBadge variant={entry.outcome} label={entry.outcome} dot />
                    </td>
                    <td className="px-6 py-3.5 text-xs text-slate-700">
                      {entry.actor?.email || entry.actor?.name || entry.actorId || 'Anonymous'}
                    </td>
                    <td className="px-6 py-3.5 text-xs">
                      <span className="font-medium text-slate-900">{entry.action}</span>
                      {entry.resourceType ? (
                        <span className="ml-2 text-slate-500">
                          ({entry.resourceType})
                        </span>
                      ) : null}
                    </td>
                    <td className="px-6 py-3.5 font-mono text-[11px] text-slate-500">
                      {entry.requestId}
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
