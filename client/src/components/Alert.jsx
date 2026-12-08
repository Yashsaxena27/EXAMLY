import { AlertCircle, CheckCircle2, Info } from 'lucide-react';

const STYLES = {
  error: {
    container: 'border-rose-200 bg-rose-50 text-rose-800',
    Icon: AlertCircle,
  },
  success: {
    container: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    Icon: CheckCircle2,
  },
  info: {
    container: 'border-indigo-200 bg-indigo-50 text-indigo-800',
    Icon: Info,
  },
};

export default function Alert({ variant = 'error', message, className = '' }) {
  if (!message) return null;
  const { container, Icon } = STYLES[variant] || STYLES.error;

  return (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm ${container} ${className}`}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
}
