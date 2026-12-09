const VARIANT_STYLES = {
  submitted: 'bg-indigo-50 text-indigo-700 border-indigo-200/70',
  completed: 'bg-emerald-50 text-emerald-700 border-emerald-200/70',
  in_progress: 'bg-amber-50 text-amber-700 border-amber-200/70',
  active: 'bg-emerald-50 text-emerald-700 border-emerald-200/70',
  inactive: 'bg-slate-100 text-slate-600 border-slate-200',
  easy: 'bg-emerald-50 text-emerald-700 border-emerald-200/70',
  medium: 'bg-amber-50 text-amber-700 border-amber-200/70',
  hard: 'bg-rose-50 text-rose-700 border-rose-200/70',
  success: 'bg-emerald-50 text-emerald-700 border-emerald-200/70',
  failure: 'bg-amber-50 text-amber-700 border-amber-200/70',
  denied: 'bg-rose-50 text-rose-700 border-rose-200/70',
  neutral: 'bg-slate-100 text-slate-700 border-slate-200',
};

export default function StatusBadge({ variant = 'neutral', label, dot = false }) {
  const style = VARIANT_STYLES[variant] || VARIANT_STYLES.neutral;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${style}`}
    >
      {dot ? (
        <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
      ) : null}
      {label}
    </span>
  );
}
