# EXAMLY Architecture

## Overview

EXAMLY is a full-stack online assessment platform built on Node.js, Express 5, MongoDB/Mongoose, and React 19 + Vite. It separates untrusted client rendering from server-authoritative timing, grading, access control, and security auditability.

## Frontend Architecture (`client/`)

- **SPA Routing & Guards:** React Router v7 with `PublicRoute`, `ProtectedRoute`, and `AdminRoute` in [RouteGuards.jsx](../client/src/components/RouteGuards.jsx). Route guards improve UX, while all authorization is enforced server-side.
- **Session Management:** `AuthContext` restores user state via `GET /api/auth/me` using `HttpOnly` cookies (`withCredentials: true`). No JWTs or credentials are stored in `localStorage` or `sessionStorage`.
- **CSRF Client Integration:** [api.js](../client/src/services/api.js) reads the `examly_csrf` cookie via an Axios request interceptor and attaches `X-CSRF-Token` on `POST`, `PUT`, `PATCH`, and `DELETE` requests.
- **Pages:** Auth (`LoginPage`, `RegisterPage`), Student (`StudentDashboardPage`, `HistoryPage`), Exam (`ExamPage`, `ResultPage`), and Admin (`AdminDashboardPage`, `AdminQuestionsPage`).

## Backend Module Separation (`server/src/`)

- **`app.js` / `server.js`:** Startup configuration checks, `trust proxy`, `requestContext` correlation IDs, Helmet CSP & security headers, origin-restricted CORS, rate limiters, JSON size cap (`100kb`), cookie parser, CSRF middleware, API routes, Swagger UI (`/api/docs`), and production SPA fallback (`client/dist/`).
- **`routes/`:** Thin Express routers binding middleware (`authenticate`, `requireAdmin`, `validate`, `validateObjectId`, route-specific rate limiters) to controllers.
- **`validators/`:** Strict Zod schemas rejecting non-primitive types (NoSQL injection defense) and enforcing bounded lengths/enums.
- **`controllers/`:** HTTP translation layer (`authController`, `examController`, `adminController`, `analyticsController`, `healthController`).
- **`services/`:** Core business rules (`examService`, `auditService`, `analyticsService`).
- **`models/`:** Mongoose schemas and indexes (`User`, `Question`, `Attempt`, `AuditLog`).
- **`utils/`:** JWT signing/verification (`HS256`), cookie/CSRF issuance, and response serializers (`serializers.js`) that enforce answer-key isolation.

## Examination Lifecycle & Answer Isolation

1. **Start/Resume (`POST /api/exams/start`):**
   - Checks for an existing `in_progress` attempt for `req.user._id`. If found and expired, auto-finalizes it first.
   - Otherwise samples 10 active questions using balanced category/difficulty selection (`selectBalancedQuestions`) and embeds immutable snapshots (`questionText`, `options`, `correctOptionIndex`, `explanation`, `category`, `difficulty`) into a new `Attempt` document with `startedAt` and `expiresAt = startedAt + 10m`.
   - Enforces at most one active attempt per user via MongoDB partial unique index `{ userId: 1 }` (`status: 'in_progress'`) and duplicate-key recovery (`error.code === 11000`).
2. **Pre-Submission Isolation:**
   - `serializeActiveAttempt` strips `correctOptionIndex` and `explanation` from every active exam response.
   - `GET /api/exams/:attemptId/result` returns `403` while `status === 'in_progress'` (unless expired, in which case it auto-finalizes first).
3. **Atomic Answer Persistence (`PATCH /api/exams/:attemptId/answers`):**
   - Verifies ownership, `status === 'in_progress'`, `expiresAt > now`, and question membership, then performs an atomic positional update (`questions.$.selectedOptionIndex`) with `$inc: { __v: 1 }`.
4. **Concurrency-Safe Finalization (`POST /api/exams/:attemptId/submit` & Auto-Expiry):**
   - `finalizeAttemptAtomic` performs a compare-and-swap `findOneAndUpdate` matching `{ _id, userId, status: 'in_progress', __v }` so only one request can transition `in_progress` -> `submitted` and compute `score`, `correctCount`, `wrongCount`, `unansweredCount`, and `timeTakenSeconds`.

## Deployment Architecture

In production (`NODE_ENV=production`), a single Node/Express process serves both `/api/*` and the compiled Vite bundle from `client/dist/` (single-origin architecture), removing cross-origin cookie friction while allowing explicit `CLIENT_URL` CORS origins when configured.
