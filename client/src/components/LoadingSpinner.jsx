import { Loader2 } from 'lucide-react';

export default function LoadingSpinner({ label = 'Loading...', fullScreen = false }) {
  const content = (
    <div className="flex flex-col items-center justify-center gap-3 py-12 text-slate-600">
      <Loader2 className="h-7 w-7 animate-spin text-indigo-600" aria-hidden="true" />
      <p className="text-sm font-medium">{label}</p>
    </div>
  );

  if (fullScreen) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        {content}
      </div>
    );
  }

  return content;
}
