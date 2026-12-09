export default function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  accent = 'indigo',
  live = false,
  badge = null,
}) {
  const accentMap = {
    indigo: 'bg-indigo-50 text-indigo-600',
    violet: 'bg-violet-50 text-violet-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
    rose: 'bg-rose-50 text-rose-600',
    slate: 'bg-slate-100 text-slate-600',
  };

  return (
    <div
      className={`examly-card-interactive p-5 ${
        live ? 'border-l-4 border-l-emerald-500' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-3 mb-3">
        <p className="text-sm font-medium text-slate-600">{label}</p>
        {Icon ? (
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
              accentMap[accent] || accentMap.indigo
            }`}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
          </div>
        ) : null}
      </div>

      <div className="flex flex-wrap items-baseline gap-2">
        <p className="font-mono text-2xl font-semibold tracking-tight text-slate-900 tabular-nums sm:text-3xl">
          {value}
        </p>
        {live ? (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            Live now
          </span>
        ) : null}
        {badge}
      </div>

      {hint ? <p className="mt-1.5 text-xs text-slate-500">{hint}</p> : null}
    </div>
  );
}
