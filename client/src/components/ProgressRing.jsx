export default function ProgressRing({
  percentage = 0,
  label,
  subtitle,
  size = 96,
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(percentage)));
  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - clamped / 100);

  let strokeColor = 'text-indigo-600';
  let statusText = subtitle;
  if (clamped >= 80) {
    strokeColor = 'text-emerald-500';
    statusText = statusText || 'Strong';
  } else if (clamped >= 60) {
    strokeColor = 'text-indigo-600';
    statusText = statusText || 'Proficient';
  } else {
    strokeColor = 'text-amber-500';
    statusText = statusText || 'Needs Focus';
  }

  return (
    <div className="flex flex-col items-center text-center">
      <div
        className="relative mb-2.5"
        style={{ width: size, height: size }}
      >
        <svg className="h-full w-full" viewBox="0 0 100 100" aria-hidden="true">
          <circle
            className="text-slate-100 stroke-current"
            strokeWidth="8"
            cx="50"
            cy="50"
            r={radius}
            fill="transparent"
          />
          <circle
            className={`${strokeColor} progress-ring-circle stroke-current`}
            strokeWidth="8"
            strokeLinecap="round"
            cx="50"
            cy="50"
            r={radius}
            fill="transparent"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="font-mono text-base font-semibold text-slate-900 tabular-nums">
            {clamped}%
          </span>
        </div>
      </div>
      <span
        className="max-w-[140px] truncate text-sm font-medium text-slate-900"
        title={label}
      >
        {label}
      </span>
      <span className="text-xs text-slate-500">{statusText}</span>
    </div>
  );
}
