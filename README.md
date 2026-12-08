# EXAMLY

EXAMLY is a full-stack, security-focused Online Examination Platform built with the MERN stack (MongoDB, Express.js, React, Node.js). It provides role-based access for students and administrators, server-authoritative timed examinations, atomic answer persistence, and post-submission result reviews.

## Features

- **Cookie-Based Authentication:** JWT tokens signed server-side and stored in `HttpOnly`, `SameSite=Lax` cookies (`Secure` in production), with bcrypt password hashing (`cost = 12`).
- **Role-Based Access Control:** Separate Student and Administrator workflows enforced by backend middleware (`authenticate`, `requireAdmin`) and frontend route guards (`PublicRoute`, `ProtectedRoute`, `AdminRoute`).
- **Server-Authoritative Timed Exams:** 10 randomized active questions snapshotted into each `Attempt` document with persisted `startedAt` and `expiresAt` (10-minute window).
- **Answer-Key Isolation:** Dedicated response serializers prevent `correctOptionIndex` and `explanation` from ever being exposed before exam submission.
- **Concurrency-Safe Persistence & Finalization:** MongoDB partial unique index ensures at most one `in_progress` attempt per student; atomic conditional updates and compare-and-swap version checks prevent duplicate submissions and answer/submission races.
- **Student Dashboard & History:** Real-time stats (total attempts, best score, average score), active exam resume banner, paginated attempt history, and detailed post-submission question review.
- **Admin Console:** Real database metrics and complete CRUD management for the question bank without altering existing attempt snapshots.

## Technology Stack

- **Frontend:** React 19, Vite, JavaScript, Tailwind CSS v3, React Router v7, Axios (`withCredentials: true`), Lucide React
- **Backend:** Node.js (ES Modules), Express 5, Mongoose 9, MongoDB Atlas, JWT (`jsonwebtoken`), `bcrypt`, `zod`, `helmet`, `express-rate-limit`, `cookie-parser`, `cors`
- **Testing:** Vitest, Supertest, `mongodb-memory-server`

## Architecture

1. **Client (`client/`):** React SPA communicating with `/api` via Axios with HTTP-only cookie credentials. In development, Vite proxies `/api` requests to `http://localhost:5000`.
2. **API Server (`server/`):** Layered Express architecture (`routes` → `validators` / `middleware` → `controllers` → `services` → `models` → `serializers`).
3. **Database (MongoDB Atlas):**
   - `User`: normalized unique email, `select: false` password hash, `student | admin` role.
   - `Question`: 4 options, server-only `correctOptionIndex`, explanation, category, difficulty, `isActive` flag.
   - `Attempt`: embedded 10-question snapshots, `in_progress | submitted` status, server timestamps, partial unique index `{ userId: 1 }` for `status: "in_progress"`.

## Folder Structure

```text
EXAMLY/
├── client/
│   ├── src/
│   │   ├── components/      # Reusable UI, modals, navbar, route guards
│   │   ├── context/         # AuthContext (session restoration via /api/auth/me)
│   │   ├── hooks/           # useAuth hook
│   │   ├── layouts/         # Authenticated app layout
│   │   ├── pages/
│   │   │   ├── admin/       # AdminDashboardPage, AdminQuestionsPage
│   │   │   ├── auth/        # LoginPage, RegisterPage
│   │   │   ├── exam/        # ExamPage, ResultPage
│   │   │   └── student/     # StudentDashboardPage, HistoryPage
│   │   ├── services/        # Axios client and API service modules
│   │   └── utils/           # Time & date formatters
│   └── vite.config.js
├── server/
│   ├── src/
│   │   ├── config/          # MongoDB connection and status helper
│   │   ├── controllers/     # Request handlers for auth, exams, admin, health
│   │   ├── middleware/      # Auth, admin guard, Zod validation, rate limiters, error handler
│   │   ├── models/          # Mongoose schemas (User, Question, Attempt)
│   │   ├── routes/          # Express route definitions
│   │   ├── seeds/           # Idempotent question catalog and admin seed scripts
│   │   ├── services/        # Exam engine & atomic state transitions
│   │   ├── utils/           # JWT cookie helpers and response serializers
│   │   └── validators/      # Zod validation schemas
│   └── tests/               # Vitest + Supertest integration test suites
├── package.json             # Root scripts for concurrent dev, build, and tests
└── README.md
```

## Prerequisites

- Node.js `>= 20` (tested on `v22.23.1`)
- npm `>= 10`
- Git
- MongoDB Atlas cluster URI (for local/production runtime)

## Installation

Install all dependencies across root, client, and server:

```bash
npm run install:all
```

## Environment Setup

Copy the server environment template and fill in your credentials:

```bash
cp server/.env.example server/.env
```

Required variables in `server/.env`:

| Variable | Purpose |
| --- | --- |
| `NODE_ENV` | `development` or `production` |
| `PORT` | Backend HTTP port (default `5000`) |
| `CLIENT_URL` | Frontend origin for CORS (e.g. `http://localhost:5173`) |
| `MONGODB_URI` | MongoDB Atlas connection string |
| `JWT_SECRET` | Strong random secret used to sign JWT session cookies |
| `JWT_EXPIRES_IN` | Token/cookie lifetime (e.g. `1d`) |
| `ADMIN_NAME` | Display name for the seeded admin account |
| `ADMIN_EMAIL` | Email address for the seeded admin account |
| `ADMIN_PASSWORD` | Password (min 8 chars) for the seeded admin account |

Never commit `.env` files, database credentials, or secrets.

## Database Seeding & Admin Setup

1. Seed the 24-question initial catalog (idempotent):

```bash
npm --prefix server run seed:questions
```

2. Create the administrator account from `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `server/.env` (idempotent):

```bash
npm --prefix server run seed:admin
```

Student registrations via the UI or `POST /api/auth/register` always assign `role: "student"`.

## Running Locally

Start both the Vite frontend (`http://localhost:5173`) and Express backend (`http://localhost:5000`) concurrently:

```bash
npm run dev
```

Or run each server independently:

```bash
npm run dev:server
npm run dev:client
```

## API Endpoint Summary

- **Health:** `GET /api/health`
- **Auth:** `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`
- **Exams (Authenticated):**
  - `POST /api/exams/start` — Start a new 10-question attempt or resume an active one
  - `GET /api/exams/active` — Check for an active in-progress attempt (auto-finalizes if expired)
  - `GET /api/exams/:attemptId` — Fetch active attempt state without answer keys
  - `PATCH /api/exams/:attemptId/answers` — Save an answer atomically before expiry
  - `POST /api/exams/:attemptId/submit` — Concurrency-safe exam finalization and server-side scoring
  - `GET /api/exams/:attemptId/result` — Post-submission result and question review
- **History (Authenticated):** `GET /api/history` — Paginated attempt history and summary stats
- **Admin (`role === "admin"`):**
  - `GET /api/admin/dashboard`
  - `GET /api/admin/questions`
  - `POST /api/admin/questions`
  - `PATCH /api/admin/questions/:id`
  - `DELETE /api/admin/questions/:id`

## Security Implementation

- Passwords hashed with `bcrypt` (12 salt rounds) and excluded by default (`select: false`).
- Session JWTs stored strictly in `HttpOnly` cookies (never `localStorage`).
- Helmet HTTP security headers, explicit CORS origin with `credentials: true`, global API and strict login rate limiting, and Zod payload validation.
- Server-only `correctOptionIndex` and `explanation` stripped from all pre-submission student endpoints.
- Server-authoritative `expiresAt` checks on every resume, answer-save, submit, and result request.

## Testing & Production Build

Run the backend Vitest + Supertest integration suite (uses `mongodb-memory-server` for isolated database testing):

```bash
npm test
```

Run the Playwright end-to-end browser suite (tests production build served by Express):

```bash
npm run build
npm run test:e2e
```

Build the frontend production bundle:

```bash
npm run build
```

## Deployment Preparation (Render Single-Origin)

EXAMLY is configured for single-origin deployment on Render via [render.yaml](render.yaml). In production (`NODE_ENV=production`), Express serves the Vite build from `client/dist/` while routing `/api/*` to the backend API (and returning JSON `404` for unknown `/api/*` routes).

1. Connect the GitHub repository in Render (Blueprint from `render.yaml` or Web Service).
2. Set Build Command: `npm run install:all && npm run build`
3. Set Start Command: `npm start`
4. Set Health Check Path: `/api/health`
5. Configure production environment variables in Render (`NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, `CLIENT_URL`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`).
6. Run `npm --prefix server run seed:questions` and `npm --prefix server run seed:admin` against the production database.
