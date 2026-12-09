import { useEffect, useState } from 'react';
import { BarChart3, Clock, Layers, Target } from 'lucide-react';
import Alert from '../../components/Alert.jsx';
import LoadingSpinner from '../../components/LoadingSpinner.jsx';
import StatCard from '../../components/StatCard.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { getApiErrorMessage } from '../../services/api.js';
import {
  fetchAdminAnalyticsOverview,
  fetchAdminAttemptAnalytics,
  fetchAdminCategoryAnalytics,
} from '../../services/adminService.js';
import { formatDuration } from '../../utils/formatters.js';

export default function AdminAnalyticsPage() {
  const [overviewData, setOverviewData] = useState(null);
  const [categoriesData, setCategoriesData] = useState([]);
  const [dailyTrend, setDailyTrend] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function loadAnalytics() {
      setLoading(true);
      setError('');
      try {
        const [overview, categories, attempts] = await Promise.all([
          fetchAdminAnalyticsOverview(),
          fetchAdminCategoryAnalytics(),
          fetchAdminAttemptAnalytics({ page: 1, limit: 10 }),
        ]);
        if (!active) return;
        setOverviewData(overview);
        setCategoriesData(categories.categories || []);
        setDailyTrend(attempts.dailyTrend || []);
      } catch (err) {
        if (active) {
          setError(getApiErrorMessage(err, 'Failed to load analytics.'));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }
    loadAnalytics();
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return <LoadingSpinner label="Loading platform analytics..." />;
  }

  const overview = overviewData?.overview || {};
  const scoreDistribution = overviewData?.scoreDistribution || [];
  const difficultyPerformance = overviewData?.difficultyPerformance || [];
  const maxBand = Math.max(1, ...scoreDistribution.map((b) => b.count));

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Examination Analytics
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Historical performance aggregated directly from submitted attempt snapshots.
        </p>
      </div>

      <Alert variant="error" message={error} />

      <section className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Completion Rate"
          value={`${overview.completionRate ?? 0}%`}
          hint={`${overview.totalSubmittedAttempts ?? 0} submitted / ${overview.totalInProgressAttempts ?? 0} active`}
          icon={Target}
          accent="indigo"
        />
        <StatCard
          label="Average Score"
          value={`${overview.averageScore ?? 0} / 10`}
          hint={`${overview.averagePercentage ?? 0}% mean percentage`}
          icon={BarChart3}
          accent="emerald"
        />
        <StatCard
          label="Avg Time Taken"
          value={formatDuration(overview.averageTimeTakenSeconds ?? 0)}
          hint="Across submitted exams"
          icon={Clock}
          accent="amber"
        />
        <StatCard
          label="Active Categories"
          value={categoriesData.length}
          hint={`${overview.activeQuestions ?? 0} active questions`}
          icon={Layers}
          accent="violet"
        />
      </section>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        {/* Score Distribution */}
        <section className="examly-card p-6">
          <h2 className="mb-5 text-base font-semibold text-slate-900">
            Score Distribution Bands
          </h2>
          {overview.totalSubmittedAttempts === 0 ? (
            <p className="py-10 text-center text-sm text-slate-500">
              No submitted attempts yet to plot distribution bands.
            </p>
          ) : (
            <div className="space-y-4">
              {scoreDistribution.map((band) => {
                const widthPct = Math.round((band.count / maxBand) * 100);
                return (
                  <div key={band.band} className="space-y-1.5">
                    <div className="flex justify-between text-xs font-medium text-slate-700">
                      <span>{band.band}</span>
                      <span className="font-mono font-semibold">{band.count} attempts</span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-indigo-600 transition-all"
                        style={{ width: `${band.count > 0 ? Math.max(4, widthPct) : 0}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Difficulty Breakdown */}
        <section className="examly-card p-6">
          <h2 className="mb-5 text-base font-semibold text-slate-900">
            Accuracy by Difficulty
          </h2>
          {difficultyPerformance.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-500">
              Difficulty breakdown appears after submitted attempts are recorded.
            </p>
          ) : (
            <div className="space-y-4">
              {difficultyPerformance.map((item) => (
                <div
                  key={item.difficulty}
                  className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/50 p-4"
                >
                  <div className="flex items-center gap-3">
                    <StatusBadge variant={item.difficulty} label={item.difficulty} />
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        {item.correctCount} / {item.totalQuestions} correct
                      </p>
                      <p className="text-xs text-slate-500">
                        {item.answeredQuestions} answered across submissions
                      </p>
                    </div>
                  </div>
                  <span className="font-mono text-lg font-bold text-slate-900 tabular-nums">
                    {item.accuracyPercentage}%
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Category Table */}
      <section className="examly-card overflow-hidden">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="text-base font-semibold text-slate-900">
            Category Pool &amp; Historical Accuracy
          </h2>
        </div>

        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full whitespace-nowrap text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-6 py-3">Category</th>
                <th className="px-6 py-3 text-center">Bank (Active / Total)</th>
                <th className="px-6 py-3 text-center">Appearances</th>
                <th className="px-6 py-3 text-center">Correct</th>
                <th className="px-6 py-3">Accuracy</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {categoriesData.map((cat) => (
                <tr key={cat.category} className="hover:bg-slate-50/70">
                  <td className="px-6 py-4 font-semibold text-slate-900">
                    {cat.category}
                  </td>
                  <td className="px-6 py-4 text-center font-mono text-slate-600 tabular-nums">
                    {cat.bankActiveQuestions} / {cat.bankTotalQuestions}
                  </td>
                  <td className="px-6 py-4 text-center font-mono text-slate-600 tabular-nums">
                    {cat.attemptAppearances}
                  </td>
                  <td className="px-6 py-4 text-center font-mono text-slate-600 tabular-nums">
                    {cat.correctCount}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="h-2 w-28 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full ${
                            cat.accuracyPercentage >= 75
                              ? 'bg-emerald-500'
                              : cat.accuracyPercentage >= 50
                                ? 'bg-indigo-600'
                                : 'bg-amber-500'
                          }`}
                          style={{ width: `${cat.accuracyPercentage}%` }}
                        />
                      </div>
                      <span className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
                        {cat.accuracyPercentage}%
                      </span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {dailyTrend.length > 0 ? (
        <section className="examly-card p-6">
          <h2 className="mb-4 text-base font-semibold text-slate-900">
            14-Day Submission Volume
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-7">
            {dailyTrend.map((day) => (
              <div
                key={day.date}
                className="rounded-xl border border-slate-200 bg-slate-50/60 p-3 text-center"
              >
                <p className="text-xs font-medium text-slate-500">{day.date}</p>
                <p className="mt-1 font-mono text-lg font-bold text-indigo-600">
                  {day.submittedCount}
                </p>
                <p className="text-[11px] text-slate-500">
                  Avg {day.averageScore}/10
                </p>
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
