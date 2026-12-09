import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Flag,
  Lock,
  PlayCircle,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react';
import BrandLogo from '../components/BrandLogo.jsx';

const DEMO_QUESTIONS = [
  {
    number: 1,
    category: 'Class 10 - Mathematics',
    text: 'Solve for x in the equation: 2x + 4 = 10.',
    options: ['2', '3', '4', '5'],
  },
  {
    number: 2,
    category: 'Class 10 - Science',
    text: 'Which gas do green plants absorb from the air during photosynthesis?',
    options: ['Nitrogen', 'Carbon dioxide', 'Argon', 'Helium'],
  },
  {
    number: 3,
    category: 'Class 12 - General Knowledge',
    text: 'Who wrote the national anthem of India, "Jana Gana Mana"?',
    options: [
      'Bankim Chandra Chatterjee',
      'Rabindranath Tagore',
      'Sarojini Naidu',
      'Subramania Bharati',
    ],
  },
];

export default function LandingPage() {
  const [demoIndex, setDemoIndex] = useState(0);
  const [demoSelections, setDemoSelections] = useState({ 0: 1 });
  const [demoFlagged, setDemoFlagged] = useState({ 2: true });

  const activeDemo = DEMO_QUESTIONS[demoIndex];
  const answeredTotal = Object.keys(demoSelections).length;

  function selectDemoOption(optionIdx) {
    setDemoSelections((prev) => ({ ...prev, [demoIndex]: optionIdx }));
  }

  function toggleDemoFlag() {
    setDemoFlagged((prev) => ({ ...prev, [demoIndex]: !prev[demoIndex] }));
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Fixed Translucent Navbar */}
      <nav className="fixed top-0 z-50 w-full border-b border-slate-200 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-6">
          <div className="flex items-center gap-10">
            <Link to="/" className="inline-flex items-center">
              <BrandLogo size="lg" />
            </Link>
            <div className="hidden items-center gap-7 md:flex">
              <a
                href="#preview"
                className="text-sm font-medium text-slate-600 transition-colors hover:text-slate-900"
              >
                Workspace
              </a>
              <a
                href="#features"
                className="text-sm font-medium text-slate-600 transition-colors hover:text-slate-900"
              >
                Features
              </a>
              <a
                href="#security"
                className="text-sm font-medium text-slate-600 transition-colors hover:text-slate-900"
              >
                Security
              </a>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/login"
              className="hidden rounded-lg px-4 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 sm:inline-flex"
            >
              Sign In
            </Link>
            <Link
              to="/register"
              className="examly-btn-primary px-5 py-2.5"
            >
              Get Started
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="px-6 pt-36 pb-16 sm:pt-40 sm:pb-20">
        <div className="mx-auto max-w-4xl text-center">
          <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-indigo-100 bg-indigo-50 px-3.5 py-1.5">
            <span className="h-2 w-2 rounded-full bg-indigo-600" />
            <span className="text-xs font-semibold uppercase tracking-wide text-indigo-600">
              Built for Schools, Class 10 &amp; 12, and Recruiters
            </span>
          </div>

          <h1 className="mb-6 text-5xl font-bold tracking-tight text-slate-900 sm:text-6xl md:text-7xl">
            Examinations,
            <br />
            <span className="font-serif italic font-normal text-indigo-600">
              Simplified.
            </span>
          </h1>

          <p className="mx-auto mb-10 max-w-2xl text-lg leading-relaxed text-slate-600 sm:text-xl">
            Conduct timed, tamper-resistant assessments with instant server-side
            grading, topic mastery analytics, and full security auditability.
          </p>

          <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link
              to="/register"
              className="examly-btn-primary w-full px-8 py-3.5 text-base sm:w-auto"
            >
              Create Student Account
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <a
              href="#preview"
              className="examly-btn-secondary w-full px-8 py-3.5 text-base sm:w-auto"
            >
              <PlayCircle className="h-4 w-4 text-indigo-600" aria-hidden="true" />
              Try Interactive Preview
            </a>
          </div>

          <p className="mt-6 text-sm text-slate-500">
            Already registered?{' '}
            <Link to="/login" className="font-semibold text-indigo-600 hover:text-indigo-700">
              Sign in as Student or Administrator
            </Link>
          </p>
        </div>
      </section>

      {/* Interactive Workspace Mockup */}
      <section id="preview" className="px-6 pb-24 sm:pb-32 scroll-mt-24">
        <div className="mx-auto max-w-6xl">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">
            {/* Browser Chrome */}
            <div className="flex items-center gap-2 border-b border-slate-200 bg-slate-50 px-4 py-3">
              <div className="flex gap-1.5" aria-hidden="true">
                <div className="h-3 w-3 rounded-full bg-slate-300" />
                <div className="h-3 w-3 rounded-full bg-slate-300" />
                <div className="h-3 w-3 rounded-full bg-slate-300" />
              </div>
              <div className="mx-auto flex w-64 items-center justify-center gap-2 rounded-md border border-slate-200 bg-white px-3 py-1 text-xs text-slate-500">
                <Lock className="h-3 w-3 text-emerald-600" aria-hidden="true" />
                <span>examly.app/exam/preview</span>
              </div>
            </div>

            {/* Interactive Exam Preview */}
            <div className="grid grid-cols-1 gap-6 bg-slate-50 p-6 sm:p-8 lg:grid-cols-12">
              <div className="space-y-5 lg:col-span-4">
                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Time Remaining
                  </p>
                  <p className="font-mono text-3xl font-bold tracking-tight text-indigo-600 tabular-nums">
                    09:42
                  </p>
                  <p className="mt-2 text-xs text-slate-500">
                    Server-enforced countdown synced across refreshes
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="mb-4 flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-slate-900">
                      Question Navigator
                    </h3>
                    <span className="font-mono text-xs font-medium text-slate-500">
                      {answeredTotal}/{DEMO_QUESTIONS.length}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    {DEMO_QUESTIONS.map((q, idx) => {
                      const isCurrent = idx === demoIndex;
                      const isAnswered = demoSelections[idx] !== undefined;
                      const isFlagged = Boolean(demoFlagged[idx]);
                      return (
                        <button
                          key={q.number}
                          type="button"
                          onClick={() => setDemoIndex(idx)}
                          className={`relative flex h-10 items-center justify-center rounded-lg text-xs font-semibold transition-all ${
                            isCurrent
                              ? 'border-2 border-indigo-600 bg-indigo-50 text-indigo-700 ring-2 ring-indigo-600/20'
                              : isAnswered
                                ? 'bg-indigo-600 text-white'
                                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          {q.number}
                          {isFlagged ? (
                            <span
                              className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full border-2 border-white bg-amber-500"
                              aria-label="Flagged"
                            />
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                  <p className="mt-4 text-xs text-slate-500">
                    Click a number or option to test the live interface.
                  </p>
                </div>
              </div>

              <div className="flex flex-col lg:col-span-8">
                <div className="flex flex-1 flex-col rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
                  <div className="mb-6 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
                    <div className="flex items-center gap-2.5">
                      <span className="rounded-md bg-indigo-50 px-2.5 py-1 text-xs font-semibold uppercase tracking-wide text-indigo-700">
                        Question {activeDemo.number}
                      </span>
                      <span className="text-xs font-medium text-slate-500">
                        {activeDemo.category}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={toggleDemoFlag}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                        demoFlagged[demoIndex]
                          ? 'bg-amber-50 text-amber-700 border border-amber-200'
                          : 'text-slate-500 hover:bg-slate-100'
                      }`}
                    >
                      <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                      {demoFlagged[demoIndex] ? 'Flagged' : 'Flag for review'}
                    </button>
                  </div>

                  <p className="mb-6 text-lg font-medium leading-relaxed text-slate-900">
                    {activeDemo.text}
                  </p>

                  <div className="space-y-3">
                    {activeDemo.options.map((opt, optIdx) => {
                      const selected = demoSelections[demoIndex] === optIdx;
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => selectDemoOption(optIdx)}
                          className={`flex w-full items-center gap-3.5 rounded-xl border-2 p-4 text-left transition-all ${
                            selected
                              ? 'border-indigo-600 bg-indigo-50/60 text-slate-900'
                              : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                          }`}
                        >
                          <span
                            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ${
                              selected
                                ? 'border-indigo-600 bg-indigo-600 text-white'
                                : 'border-slate-300 bg-white'
                            }`}
                          >
                            {selected ? (
                              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            ) : null}
                          </span>
                          <span className="text-sm font-medium sm:text-base">{opt}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-5">
                    <button
                      type="button"
                      disabled={demoIndex === 0}
                      onClick={() => setDemoIndex((i) => Math.max(0, i - 1))}
                      className="examly-btn-secondary py-2"
                    >
                      Previous
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setDemoIndex((i) => (i + 1) % DEMO_QUESTIONS.length)
                      }
                      className="examly-btn-primary py-2"
                    >
                      Save &amp; Next
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="bg-white py-24 scroll-mt-20">
        <div className="mx-auto max-w-7xl px-6">
          <div className="mx-auto mb-16 max-w-2xl text-center">
            <h2 className="mb-4 text-3xl font-bold tracking-tight text-slate-900">
              Everything you need to evaluate at scale
            </h2>
            <p className="text-lg text-slate-600">
              Calm, reliable assessment workflows built on server-authoritative
              guarantees.
            </p>
          </div>

          <div className="grid gap-8 md:grid-cols-3">
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50 p-8 transition-all duration-300 hover:shadow-card-hover">
              <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-white shadow-sm">
                <ShieldCheck className="h-6 w-6 text-indigo-600" aria-hidden="true" />
              </div>
              <h3 className="mb-3 text-xl font-semibold text-slate-900">
                Server-Authoritative Security
              </h3>
              <p className="leading-relaxed text-slate-600">
                Answer keys stay isolated on the server before submission, timers
                are enforced via persisted deadlines, and CSRF + HttpOnly sessions
                protect every action.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-slate-50 p-8 transition-all duration-300 hover:shadow-card-hover">
              <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-white shadow-sm">
                <BarChart3 className="h-6 w-6 text-indigo-600" aria-hidden="true" />
              </div>
              <h3 className="mb-3 text-xl font-semibold text-slate-900">
                Topic &amp; Cohort Analytics
              </h3>
              <p className="leading-relaxed text-slate-600">
                Track subject mastery rings, score distributions, and category
                accuracy using immutable attempt snapshots that never drift when
                questions are updated.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-slate-50 p-8 transition-all duration-300 hover:shadow-card-hover">
              <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-white shadow-sm">
                <Zap className="h-6 w-6 text-indigo-600" aria-hidden="true" />
              </div>
              <h3 className="mb-3 text-xl font-semibold text-slate-900">
                Instant Question Bank &amp; Grading
              </h3>
              <p className="leading-relaxed text-slate-600">
                Organize Class 10, Class 12, and subject pools in seconds. Students
                receive instant scores and question-by-question explanations upon
                submission.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Security & Auditability Strip */}
      <section id="security" className="border-t border-slate-200 bg-slate-50 py-20 scroll-mt-20">
        <div className="mx-auto max-w-6xl px-6">
          <div className="examly-card grid gap-8 p-8 md:grid-cols-2 md:items-center md:p-10">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Auditable by Design
              </span>
              <h2 className="mt-4 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Built for academic integrity and operational visibility
              </h2>
              <p className="mt-3 text-slate-600 leading-relaxed">
                Every registration, login, question bank change, and exam
                lifecycle transition is logged in an append-only audit trail with
                request correlation IDs and concurrency-safe submission locks.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="font-mono text-2xl font-bold text-indigo-600">HttpOnly</p>
                <p className="mt-1 text-xs font-medium text-slate-600">
                  HS256 JWT Cookie Sessions + CSRF Tokens
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="font-mono text-2xl font-bold text-emerald-600">Atomic</p>
                <p className="mt-1 text-xs font-medium text-slate-600">
                  Compare-and-Swap Grading &amp; Auto-Expiry
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="font-mono text-2xl font-bold text-slate-900">12 Events</p>
                <p className="mt-1 text-xs font-medium text-slate-600">
                  Append-Only Security Audit Trail
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="font-mono text-2xl font-bold text-amber-600">Zero Leaks</p>
                <p className="mt-1 text-xs font-medium text-slate-600">
                  Pre-Submission Answer Key Isolation
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="relative overflow-hidden bg-indigo-900 py-24">
        <div className="absolute inset-0 opacity-10" aria-hidden="true">
          <svg className="h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
            <defs>
              <pattern id="examly-grid" width="8" height="8" patternUnits="userSpaceOnUse">
                <path d="M 8 0 L 0 0 0 8" fill="none" stroke="white" strokeWidth="0.5" />
              </pattern>
            </defs>
            <rect width="100" height="100" fill="url(#examly-grid)" />
          </svg>
        </div>

        <div className="relative z-10 mx-auto max-w-4xl px-6 text-center">
          <h2 className="mb-6 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Ready to launch your next examination?
          </h2>
          <p className="mx-auto mb-10 max-w-2xl text-lg text-indigo-200">
            Create a student account to take a timed assessment, or sign in as an
            administrator to manage questions, students, and analytics.
          </p>
          <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link
              to="/register"
              className="w-full rounded-xl bg-white px-8 py-3.5 text-base font-semibold text-indigo-900 shadow-sm transition-colors hover:bg-indigo-50 sm:w-auto"
            >
              Create Student Account
            </Link>
            <Link
              to="/login"
              className="w-full rounded-xl border border-indigo-500/60 bg-indigo-800/40 px-8 py-3.5 text-base font-semibold text-white transition-colors hover:bg-indigo-800 sm:w-auto"
            >
              Sign In
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-slate-50 pt-14 pb-8">
        <div className="mx-auto max-w-7xl px-6">
          <div className="mb-12 grid grid-cols-2 gap-8 md:grid-cols-4">
            <div className="col-span-2">
              <Link to="/" className="mb-4 inline-flex items-center">
                <BrandLogo size="md" />
              </Link>
              <p className="max-w-xs text-sm leading-relaxed text-slate-500">
                The calm, security-focused standard for online examinations,
                automated grading, and institutional insights.
              </p>
            </div>

            <div>
              <h4 className="mb-4 text-sm font-semibold text-slate-900">Platform</h4>
              <ul className="space-y-2.5 text-sm text-slate-500">
                <li>
                  <a href="#preview" className="hover:text-indigo-600 transition-colors">
                    Exam Workspace
                  </a>
                </li>
                <li>
                  <a href="#features" className="hover:text-indigo-600 transition-colors">
                    Features
                  </a>
                </li>
                <li>
                  <a href="#security" className="hover:text-indigo-600 transition-colors">
                    Security Controls
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="mb-4 text-sm font-semibold text-slate-900">Access</h4>
              <ul className="space-y-2.5 text-sm text-slate-500">
                <li>
                  <Link to="/login" className="hover:text-indigo-600 transition-colors">
                    Sign In
                  </Link>
                </li>
                <li>
                  <Link to="/register" className="hover:text-indigo-600 transition-colors">
                    Student Registration
                  </Link>
                </li>
                <li>
                  <a
                    href="/api/docs"
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-indigo-600 transition-colors"
                  >
                    API Documentation
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <div className="flex flex-col items-center justify-between gap-4 border-t border-slate-200 pt-6 text-sm text-slate-400 sm:flex-row">
            <p>© {new Date().getFullYear()} EXAMLY. Online Examination Platform.</p>
            <p className="text-xs text-slate-500">
              Server-Authoritative Timing &amp; Auditability
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
