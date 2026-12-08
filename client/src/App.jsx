import { Route, Routes } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';

function HomeShell() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-6 w-6 text-indigo-600" aria-hidden="true" />
            <span className="text-lg font-semibold tracking-tight">EXAMLY</span>
          </div>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
            Phase 1 Foundation
          </span>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 items-center justify-center px-6 py-16">
        <div className="max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <ShieldCheck className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            EXAMLY Platform Shell
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Secure Online Examination Platform foundation is initialized and ready for upcoming
            modules.
          </p>
        </div>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomeShell />} />
      <Route path="*" element={<HomeShell />} />
    </Routes>
  );
}
