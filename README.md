<div align="center">

# EXAMLY — Online Examination Platform

**Test Your Knowledge. Track Your Progress. Own Your Results.**

A full-stack MERN online assessment platform built with server-authoritative exam timing, strict answer-key isolation, CSRF and cookie-based JWT security, atomic concurrency controls, audit logging, and real-time analytics.

[![Live Demo](https://img.shields.io/badge/Live_Demo-examly--yb1h.onrender.com-4F46E5?style=for-the-badge&logo=render&logoColor=white)](https://examly-yb1h.onrender.com)
[![GitHub Repo](https://img.shields.io/badge/GitHub-Yashsaxena27%2FEXAMLY-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/Yashsaxena27/EXAMLY)
[![Health Check](https://img.shields.io/badge/API_Health-%2Fapi%2Fhealth-10B981?style=for-the-badge)](https://examly-yb1h.onrender.com/api/health)

![MongoDB Atlas](https://img.shields.io/badge/MongoDB_Atlas-47A248?style=flat-square&logo=mongodb&logoColor=white)
![Express.js](https://img.shields.io/badge/Express.js_5-000000?style=flat-square&logo=express&logoColor=white)
![React](https://img.shields.io/badge/React_19-20232A?style=flat-square&logo=react&logoColor=61DAFB)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=flat-square&logo=nodedotjs&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-ES2023-F7DF1E?style=flat-square&logo=javascript&logoColor=black)
![Vitest](https://img.shields.io/badge/Vitest-38%2F38_Passed-6E9F18?style=flat-square&logo=vitest&logoColor=white)
![Playwright](https://img.shields.io/badge/Playwright_E2E-4%2F4_Passed-2EAD33?style=flat-square&logo=playwright&logoColor=white)

</div>

---

## Table of Contents

- [Feature Overview](#feature-overview)
- [Application Screenshots](#application-screenshots)
- [System Architecture](#system-architecture)
- [Technical Implementation & Security](#technical-implementation--security)
- [Assignment Requirements – Implementation Checklist](#assignment-requirements--implementation-checklist)
- [Demo Credentials](#demo-credentials)
- [API Documentation](#api-documentation)
- [Project Structure](#project-structure)
- [Installation & Local Setup](#installation--local-setup)
- [Testing & Quality Assurance](#testing--quality-assurance)
- [Production Deployment (Render)](#production-deployment-render)
- [Walkthrough Video](#walkthrough-video)
- [Future Improvements](#future-improvements)
- [Author](#author)

---

## Feature Overview

| Capability | Description |
| :--- | :--- |
| **Secure Authentication** | Email/password signup and login with `bcrypt` (`12` rounds), `HS256` JWTs in `HttpOnly`, `SameSite=Lax` cookies, role isolation, and logout invalidation. |
| **Interactive Exam Interface** | Distraction-free single-question screen with Next/Previous navigation, a jumpable 10-question navigator, answered/unanswered/flagged states, and instant optimistic + server answer persistence. |
| **Server-Synced Countdown Timer** | 10-minute examination window (`startedAt` and `expiresAt`) persisted on the server (`serverTime` clock offset sync) so browser refreshes or re-logins never reset remaining time. |
| **Automatic & Atomic Submission** | Auto-submits upon client countdown expiry or any subsequent server check once `expiresAt` passes, backed by an optimistic-locking (`__v`) compare-and-swap transition preventing double submission. |
| **Result Review & Explanations** | Instant score summary (total score, percentage, correct/wrong/unanswered counts, duration) with filterable question review and explanations unlocked strictly after submission. |
| **Student History & Analytics** | Paginated attempt history, score progression, and topic mastery breakdown highlighting strengths and weak areas. |
| **Admin Question & Operations Suite** | Full question CRUD (`POST`, `PATCH`, `DELETE`), category/difficulty/status filtering, student roster overview, institution analytics, and append-only security audit log viewer. |
| **Responsive UI** | Designed for desktop, tablet, and mobile viewports (`390px+`) with a collapsible mobile question navigator and touch-friendly option cards. |

---

## Application Screenshots

> Captured directly from the running production-built React + Express application.

<table>
  <tr>
    <td width="50%">
      <strong>Landing Page & Interactive Preview</strong><br/>
      <img src="docs/screenshots/landing-page.png" alt="EXAMLY Landing Page" />
    </td>
    <td width="50%">
      <strong>Student Dashboard & Topic Mastery</strong><br/>
      <img src="docs/screenshots/student-dashboard.png" alt="EXAMLY Student Dashboard" />
    </td>
  </tr>
  <tr>
    <td width="50%">
      <strong>Timed Exam Interface (Desktop)</strong><br/>
      <img src="docs/screenshots/exam-interface.png" alt="EXAMLY Exam Interface" />
    </td>
    <td width="50%">
      <strong>Result Analysis & Explanations</strong><br/>
      <img src="docs/screenshots/result-review.png" alt="EXAMLY Result Review" />
    </td>
  </tr>
  <tr>
    <td width="65%">
      <strong>Admin Overview & Analytics</strong><br/>
      <img src="docs/screenshots/admin-dashboard.png" alt="EXAMLY Admin Dashboard" />
    </td>
    <td width="35%" align="center">
      <strong>Mobile Exam View (390×844)</strong><br/>
      <img src="docs/screenshots/mobile-exam.png" alt="EXAMLY Mobile Exam View" width="240" />
    </td>
  </tr>
</table>

---

## System Architecture

EXAMLY uses a **single-origin MERN architecture** in production: Express serves both the compiled React SPA (`client/dist/`) and the `/api/*` REST endpoints from the same Render web service origin, allowing strict `SameSite=Lax` + `HttpOnly` cookie sessions without cross-origin credential leakage.

```mermaid
flowchart LR
    Client["React 19 + Vite SPA<br/>(Browser / Mobile)"] -->|Same-Origin HTTPS +<br/>HttpOnly JWT + X-CSRF-Token| Express["Express 5 API & Static Host<br/>(server/src/app.js)"]

    subgraph SecurityLayer["Security & Request Pipeline"]
        direction TB
        Ctx["X-Request-ID & Structured Logs"] --> Headers["Helmet CSP + Strict CORS"]
        Headers --> Limits["Rate Limiters & 100kb JSON Cap"]
        Limits --> Csrf["Fetch-Metadata + Origin +<br/>Double-Submit CSRF Check"]
        Csrf --> Auth["JWT Cookie Auth & Admin RBAC"]
    end

    Express --> SecurityLayer
    SecurityLayer -->|"/api/auth, /api/exams,<br/>/api/history, /api/admin"| Services["Controllers, Zod Validators<br/>& Domain Services"]
    Express -->|"Non-/api routes"| Spa["Static Assets & SPA Fallback<br/>(client/dist/index.html)"]

    Services -->|"Mongoose 9<br/>Atomic CAS & Indexes"| Mongo[("MongoDB Atlas<br/>Users, Questions,<br/>Attempts, AuditLogs")]
```

- **Frontend (`client/`):** Built with React 19, React Router DOM 7, Tailwind CSS 3, and Axios (`withCredentials: true`). Route guards (`PublicRoute`, `ProtectedRoute`, `AdminRoute`) manage client navigation, while Axios automatically attaches the `X-CSRF-Token` header from the `examly_csrf` cookie.
- **Backend (`server/`):** Layered into `routes/` -> `middleware/` -> `validators/` (Zod) -> `controllers/` -> `services/` -> `models/` (Mongoose) + `utils/serializers.js`, with OpenAPI 3.0.3 Swagger UI served at `/api/docs`.

---

## Technical Implementation & Security

1. **Authentication & Session Handling (`server/src/controllers/authController.js`, `server/src/utils/jwt.js`)**
   - `POST /api/auth/register` validates inputs with Zod and explicitly forces `role: 'student'` to prevent privilege escalation via mass assignment.
   - `POST /api/auth/login` generates a `HS256` signed JWT (`jsonwebtoken`, `sub: userId`) and stores it in an `HttpOnly` cookie (`examly_token`).
2. **Password Hashing (`server/src/models/User.js`)**
   - Passwords are excluded by default (`select: false` and `toJSON` transform) and salted/hashed in a Mongoose `pre('save')` hook using `bcrypt` with cost factor `12`.
3. **HTTP-Only Cookie Configuration (`server/src/utils/jwt.js`)**
   - Auth cookies set `httpOnly: true`, `sameSite: 'lax'`, `path: '/'`, and `secure: true` when `NODE_ENV === 'production'`, preventing client-side JavaScript (`XSS`) from reading session tokens.
4. **Defense-in-Depth CSRF Protection (`server/src/middleware/csrf.js`)**
   - Non-safe API requests (`POST`, `PATCH`, `DELETE`) enforce: (a) `Sec-Fetch-Site !== 'cross-site'`, (b) rejection of HTML form content types (`application/x-www-form-urlencoded`, `multipart/form-data`, `text/plain`), (c) strict `Origin` / `Referer` allowlist checks, and (d) timing-safe (`crypto.timingSafeEqual`) double-submit comparison between the `examly_csrf` cookie and `X-CSRF-Token` header.
5. **Role-Based & Object-Level Authorization (`server/src/middleware/auth.js`, `server/src/services/examService.js`)**
   - `authenticate` verifies JWT signatures and confirms the user still exists in MongoDB. `requireAdmin` gates `/api/admin/*`.
   - Every attempt read, answer save, submission, and result lookup checks `String(attempt.userId) === String(req.user._id)`, logging `ACCESS_DENIED` on mismatches (`403`).
6. **Server-Authoritative Timing (`server/src/services/examService.js`, `client/src/pages/exam/ExamPage.jsx`)**
   - Upon starting an attempt, the server persists `startedAt` and `expiresAt` (`+10 minutes`). A partial unique MongoDB index on `{ userId: 1 }` where `status: 'in_progress'` ensures at most one active attempt per student—even under concurrent start requests.
   - On page reload, `GET /api/exams/:attemptId` returns `expiresAt` and `serverTime`; the client computes a local clock offset (`serverTime - Date.now()`) rather than resetting a browser timer. Answer updates (`PATCH /answers`) reject writes atomically if `expiresAt <= now`.
7. **Pre-Submission Answer-Key Isolation (`server/src/utils/serializers.js`)**
   - `serializeActiveAttempt()` strips `correctOptionIndex` and `explanation` completely from `/api/exams/start`, `/api/exams/active`, `/api/exams/:attemptId`, and `PATCH /answers` payloads.
   - `getAttemptResult()` enforces `attempt.status === 'submitted'` before invoking `serializeAttemptResult()`, returning HTTP `403` if a student requests `/result` while an exam is still `in_progress`.
8. **Single-Submission Protection (`server/src/services/examService.js`)**
   - `finalizeAttemptAtomic()` executes an optimistic-locking compare-and-swap query via `Attempt.findOneAndUpdate({ _id, userId, status: 'in_progress', __v }, { $set: { status: 'submitted', ...metrics }, $inc: { __v: 1 } })`. Concurrent submissions yield one `200` winner and deterministic `409 Conflict` rejections for duplicates.
9. **Database Persistence & Question Snapshots (`server/src/models/Attempt.js`)**
   - Starting an exam draws 10 unique active questions balanced across categories and difficulty (`selectBalancedQuestions` using `crypto.randomInt`) and stores full question snapshots inside the `Attempt` document so subsequent admin edits to the question bank never alter past or in-progress results.
10. **Validation, Rate Limiting & Audit Logging (`server/src/middleware/`, `server/src/services/auditService.js`)**
    - Zod schemas strip unexpected keys; `validateObjectId` rejects invalid Mongo ObjectIds (`400`).
    - Endpoint-specific rate limiters (`express-rate-limit`), Helmet CSP, `100kb` JSON body caps, `X-Request-ID` correlation, and append-only `AuditLog` entries (`12` event types with secret redaction) protect and record critical actions.

---

## Assignment Requirements – Implementation Checklist

| # | Requirement | EXAMLY Implementation | Verified Module / Route |
| :--- | :--- | :--- | :--- |
| 1 | Sign up & login using email/password | Self-registration (`/register`) and sign-in (`/login`) with Zod schema validation | `LoginPage.jsx`, `RegisterPage.jsx`, `/api/auth/register`, `/api/auth/login` |
| 2 | Secure password storage | `bcrypt` (`12` salt rounds) pre-save hash, `select: false`, omitted from `toJSON` | `server/src/models/User.js`, `server/src/utils/serializers.js` |
| 3 | Load 10 MCQs from MongoDB | Selects 10 unique active MCQs balanced across category & difficulty | `examService.js` (`startOrResumeExam`), `Attempt.js` |
| 4 | Display one question per screen | Dedicated single-question exam card (`Question X of 10`) with A–D option buttons | `client/src/pages/exam/ExamPage.jsx` |
| 5 | Next & Previous navigation | Explicit `Previous` / `Next` controls plus jumpable question number navigator | `client/src/pages/exam/ExamPage.jsx` |
| 6 | Answered / unanswered status | Live progress bar, answered counter (`X / 10`), color-coded grid pills, and review flags | `client/src/pages/exam/ExamPage.jsx` |
| 7 | 10-minute countdown timer | `EXAM_DURATION_MS = 10 * 60 * 1000` enforced on server (`expiresAt`) and synced in UI | `examService.js`, `ExamPage.jsx` |
| 8 | Auto-submit when time expires | Triggers submission at `00:00` client tick and auto-finalizes expired attempts on any server check | `ExamPage.jsx`, `examService.js` (`expireActiveAttemptIfNeeded`) |
| 9 | Reload/reopen does not reset timer | Resumes existing `in_progress` attempt using persisted `expiresAt` + `serverTime` sync | `StudentDashboardPage.jsx`, `ExamPage.jsx`, `examService.js` |
| 10 | Score, correct, wrong & explanations | Graded server-side breakdown (`score`, `correctCount`, `wrongCount`, `unansweredCount`) + explanations | `ResultPage.jsx`, `serializeAttemptResult()` |
| 11 | Attempt history (score, date, time) | Paginated table showing date, status, score (`X/10`), percentage, duration, and result link | `HistoryPage.jsx`, `/api/history` |
| 12 | Admin add, edit, delete questions | Admin Question Bank UI & RBAC-protected CRUD modals/endpoints | `AdminQuestionsPage.jsx`, `adminController.js`, `/api/admin/questions` |
| **Eval 1** | **No answers visible before submit** | `serializeActiveAttempt` excludes `correctOptionIndex` & `explanation`; `/result` returns `403` pre-submit | Verified in `serializers.js`, `exam.test.js`, `e2e/examly.spec.js` |
| **Eval 2** | **Cannot submit exam twice** | Atomic `findOneAndUpdate` (`status: 'in_progress'`, `__v` check) returns `409` on duplicate submit | Verified in `examService.js`, `performance.test.js` (15 parallel submits) |
| **Eval 3** | **Mobile device compatibility** | Responsive Tailwind layout + collapsible mobile navigator verified at `390×844` with zero overflow | Verified in `ExamPage.jsx`, `e2e/examly.spec.js`, `mobile-exam.png` |

---

## Demo Credentials

No default passwords are hardcoded in the repository or frontend source code.

### Student Account (Local & Live Demo)
- **Self-Registration:** Anyone (including evaluators) can create a student account directly at [`/register`](https://examly-yb1h.onrender.com/register) (`https://examly-yb1h.onrender.com/register`) using any valid name, email, and password (`>= 6` characters).

### Administrator Account (Local Seeding)
- Configure admin credentials inside `server/.env` (`ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` >= `8` characters) and run:

```bash
npm --prefix server run seed:admin
```

- Verified in [`server/src/seeds/seedAdmin.js`](server/src/seeds/seedAdmin.js): creates the admin user or promotes the configured email if it already exists.

### Production Demo Credentials
- Production credentials for the live deployment (`https://examly-yb1h.onrender.com`) are injected via Render environment variables and seeded directly against MongoDB Atlas—they are intentionally omitted from GitHub. For internship evaluation, use the self-registration page for student testing or the separately provided evaluation admin credentials.

---

## API Documentation

Interactive **OpenAPI 3.0.3** documentation is built into the backend at `/api/docs` (raw JSON spec at `/api/docs.json`).

<details>
<summary><strong>View All Implemented API Endpoint Groups (24 Endpoints)</strong></summary>

| Group | Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| **System** | `GET` | `/api/health` | Public | API & MongoDB connection health check |
| **Docs** | `GET` | `/api/docs` | Public | Interactive Swagger UI |
| **Docs** | `GET` | `/api/docs.json` | Public | OpenAPI 3.0.3 JSON specification |
| **Auth** | `GET` | `/api/auth/csrf` | Public | Issue/refresh CSRF cookie |
| **Auth** | `POST` | `/api/auth/register` | Public | Register student account & issue session cookies |
| **Auth** | `POST` | `/api/auth/login` | Public | Authenticate user & issue `HttpOnly` JWT cookie |
| **Auth** | `POST` | `/api/auth/logout` | Public | Clear session & CSRF cookies |
| **Auth** | `GET` | `/api/auth/me` | Authenticated | Get current authenticated profile |
| **Auth** | `PATCH` | `/api/auth/me` | Authenticated | Update current user's name |
| **Auth** | `PATCH` | `/api/auth/password` | Authenticated | Change password with current password verification |
| **Exams** | `POST` | `/api/exams/start` | Authenticated | Start 10-question exam or resume active attempt |
| **Exams** | `GET` | `/api/exams/active` | Authenticated | Fetch active attempt (or auto-submit if expired) |
| **Exams** | `GET` | `/api/exams/:attemptId` | Owner | Fetch active attempt state without answer keys |
| **Exams** | `PATCH` | `/api/exams/:attemptId/answers` | Owner | Save selected option index (`0–3`) atomically |
| **Exams** | `POST` | `/api/exams/:attemptId/submit` | Owner | Finalize attempt atomically & calculate score |
| **Exams** | `GET` | `/api/exams/:attemptId/result` | Owner | Fetch graded breakdown & explanations (post-submit) |
| **History** | `GET` | `/api/history` | Authenticated | Paginated student attempt history & summary stats |
| **History** | `GET` | `/api/history/analytics` | Authenticated | Student topic accuracy & score trend analytics |
| **Admin** | `GET` | `/api/admin/dashboard` | Admin | Overview KPIs & recent attempts |
| **Admin** | `GET` | `/api/admin/analytics/overview` | Admin | Institutional metrics & score distribution buckets |
| **Admin** | `GET` | `/api/admin/analytics/categories` | Admin | Category & difficulty-wise accuracy statistics |
| **Admin** | `GET` | `/api/admin/analytics/attempts` | Admin | Paginated attempt logs & daily submission trends |
| **Admin** | `GET` | `/api/admin/students` | Admin | Student roster & aggregate participation metrics |
| **Admin** | `GET` | `/api/admin/audit-logs` | Admin | Paginated append-only security audit log |
| **Admin** | `GET` | `/api/admin/questions` | Admin | Searchable/filterable question bank |
| **Admin** | `POST` | `/api/admin/questions` | Admin | Create new MCQ question |
| **Admin** | `PATCH` | `/api/admin/questions/:id` | Admin | Edit existing MCQ question |
| **Admin** | `DELETE` | `/api/admin/questions/:id` | Admin | Remove MCQ question |

</details>

---

## Project Structure

```text
EXAMLY/
├── .github/workflows/ci.yml        # GitHub Actions CI (syntax, Vitest, build, Playwright, audit)
├── client/                         # React + Vite frontend
│   ├── src/
│   │   ├── components/             # Reusable UI (Navbar, ProgressRing, QuestionFormModal, RouteGuards)
│   │   ├── context/                # AuthContext session state
│   │   ├── layouts/                # Authenticated AppLayout shell
│   │   ├── pages/
│   │   │   ├── auth/               # LoginPage, RegisterPage
│   │   │   ├── exam/               # ExamPage (timed MCQ runner), ResultPage
│   │   │   ├── student/            # StudentDashboardPage, HistoryPage
│   │   │   ├── admin/              # AdminDashboardPage, AdminQuestionsPage, Students, Analytics, AuditLogs
│   │   │   ├── LandingPage.jsx     # Public landing page with interactive exam preview
│   │   │   └── SettingsPage.jsx    # Profile & password management
│   │   └── services/               # Axios client (CSRF interceptor) & API service modules
│   └── package.json
├── server/                         # Node.js + Express backend
│   ├── src/
│   │   ├── config/db.js            # Mongoose connection, optional custom DNS servers, index sync
│   │   ├── controllers/            # Auth, Exam, Admin, Analytics, Health handlers
│   │   ├── docs/openapi.js         # OpenAPI 3.0.3 specification
│   │   ├── middleware/             # Auth/RBAC, CSRF, Zod validation, rate limiters, error handler
│   │   ├── models/                 # User, Question, Attempt, AuditLog schemas & indexes
│   │   ├── routes/                 # /api/auth, /api/exams, /api/history, /api/admin, /api/health
│   │   ├── seeds/                  # Idempotent seeders (60 tech MCQs, 20 school MCQs, admin)
│   │   ├── services/               # Exam engine (atomic CAS), analytics aggregations, audit logger
│   │   ├── utils/                  # JWT/cookie helpers, role/isolation serializers
│   │   ├── validators/             # Strict Zod request schemas
│   │   ├── app.js                  # Express app, Helmet CSP, CORS, Swagger UI, SPA static serving
│   │   └── server.js               # Production config check, DB startup, graceful shutdown
│   ├── tests/                      # 8 Vitest + Supertest integration, security & concurrency suites
│   └── .env.example
├── e2e/examly.spec.js              # Playwright Chromium end-to-end test suite
├── docs/                           # Architecture, security, threat model, OWASP, deployment docs
├── render.yaml                     # Single-origin Render deployment blueprint
└── package.json                    # Root dev, build, test & E2E scripts
```

---

## Installation & Local Setup

### Prerequisites
- **Node.js** `>= 20` (developed and CI-tested on Node.js `v22`) and `npm`
- A **MongoDB Atlas** cluster (or MongoDB connection URI)

### 1. Clone & Install Dependencies

```bash
git clone https://github.com/Yashsaxena27/EXAMLY.git
cd EXAMLY
npm run install:all
```

### 2. Configure Environment Variables

```bash
cp server/.env.example server/.env
```

Edit `server/.env` with your local configuration (never commit `.env` files):

| Variable | Required | Description |
| :--- | :--- | :--- |
| `NODE_ENV` | Yes | `development` locally, `production` on Render |
| `PORT` | Yes | Backend API port (`5000` locally, `10000` in `render.yaml`) |
| `CLIENT_URL` | Yes (Dev) | Frontend dev origin (`http://localhost:5173`) or deployed origin |
| `SERVE_CLIENT` | Optional | `false` in Vite dev; set `true` to serve `client/dist/` outside `NODE_ENV=production` |
| `MONGODB_URI` | Yes | MongoDB Atlas SRV connection string |
| `MONGODB_DNS_SERVERS` | Optional | Comma-separated DNS IPs (e.g., `8.8.8.8,8.8.4.4`) if local DNS fails SRV lookup; leave unset in Linux/Render |
| `JWT_SECRET` | Yes | Random signing secret (`>= 32` characters required in production) |
| `JWT_EXPIRES_IN` | Recommended | Token & cookie lifetime (default `1d`) |
| `ADMIN_NAME` | For Seeding | Display name for `seed:admin` (`EXAMLY Admin`) |
| `ADMIN_EMAIL` | For Seeding | Email address for the seeded admin account |
| `ADMIN_PASSWORD` | For Seeding | Admin password (`>= 8` characters) |

### 3. Seed Questions & Admin Account

Choose either the technical MCQ bank (`60` questions across 8 engineering categories) or the school-level sample bank (`20` Class 10 & 12 MCQs):

```bash
npm --prefix server run seed:questions   # 60 technical MCQs (idempotent)
# or: npm --prefix server run seed:school # 20 Class 10 & 12 MCQs (idempotent)

npm --prefix server run seed:admin       # Creates/promotes admin from server/.env
```

### 4. Start Development Servers & Production Preview

```bash
npm run dev       # Runs Vite (http://localhost:5173) and Express (http://localhost:5000) concurrently
```

To test a production bundle locally:

```bash
npm run build     # Outputs client/dist/
npm start         # Runs node server/src/server.js
```

---

## Testing & Quality Assurance

All verification suites run against isolated in-memory MongoDB instances (`mongodb-memory-server`) and Chromium without mutating production data:

```bash
npm test              # Backend Vitest + Supertest suite
npm run test:e2e      # Playwright Chromium E2E suite (builds/serves client/dist/)
npm run build         # Vite production bundle
```

### Verified Test Coverage

| Suite | Command | Latest Verified Result | Coverage Highlights |
| :--- | :--- | :--- | :--- |
| **Backend Integration & Security** | `npm test` | **8/8 files, 38/38 passed** | Auth & RBAC (`5`), OWASP/CSRF/NoSQLi/BOLA/CORS/headers (`13`), Exam lifecycle & isolation (`6`), Analytics (`2`), Audit logging (`3`), Concurrency races (`3`), Admin CRUD (`4`), OpenAPI docs (`2`) |
| **Playwright End-to-End** | `npm run test:e2e` | **4/4 specs passed** | Registration, login, negative auth, 10-question timed exam, live answer sync, page reload timer persistence, `390×844` mobile layout, auto-expiry submit, IDOR/BOLA isolation, Admin CRUD/analytics/audit views |
| **Frontend Production Build** | `npm run build` | **Passed** (`2.28s`) | Compiles React 19 + Tailwind CSS bundle into `client/dist/` |

Further engineering verification records live in [`docs/`](docs/): [`ARCHITECTURE.md`](docs/ARCHITECTURE.md), [`SECURITY.md`](docs/SECURITY.md), [`THREAT_MODEL.md`](docs/THREAT_MODEL.md), [`OWASP_CONTROL_MATRIX.md`](docs/OWASP_CONTROL_MATRIX.md), [`PERFORMANCE_REPORT.md`](docs/PERFORMANCE_REPORT.md), and [`TESTING.md`](docs/TESTING.md).

---

## Production Deployment (Render)

EXAMLY is deployed as a **single-origin Web Service on Render** via [`render.yaml`](render.yaml):

- **Live Application:** [https://examly-yb1h.onrender.com](https://examly-yb1h.onrender.com)
- **Health Endpoint:** [https://examly-yb1h.onrender.com/api/health](https://examly-yb1h.onrender.com/api/health)
- **Build Command:** `npm --prefix client ci --include=dev && npm --prefix server ci --omit=dev && npm run build`
  *(Installs Vite/Tailwind build dependencies for the frontend, installs production-only backend packages, and builds `client/dist/`.)*
- **Start Command:** `npm start` (`node src/server.js`)
- **Production Serving:** With `NODE_ENV=production` and `SERVE_CLIENT=true`, Express enforces `JWT_SECRET` (`>= 32` chars) and `MONGODB_URI`, syncs MongoDB indexes, routes `/api/*` requests to backend controllers + Swagger UI, and serves `client/dist/` with an SPA fallback for React Router routes (`/login`, `/dashboard`, `/exam/:attemptId`, `/admin`).
- **Required Render Env Vars:** `NODE_ENV=production`, `PORT=10000`, `SERVE_CLIENT=true`, `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN=1d`, `CLIENT_URL=https://examly-yb1h.onrender.com` (and `ADMIN_NAME` / `ADMIN_EMAIL` / `ADMIN_PASSWORD` if running `seed:admin`).

---

## Walkthrough Video

> **Submission Note (Optional / Pending):** A 3–5 minute walkthrough recording demonstrating the live EXAMLY application, answer-key isolation, timer persistence, and codebase architecture can be linked below before final internship submission.

- **Recording Link:** `[Add 3–5 Minute Demo & Code Walkthrough Link Here]`

---

## Future Improvements

- Multi-exam tracks / scheduled test windows with configurable question counts and durations per exam.
- Bulk CSV/JSON question import and export in the Admin Question Bank.
- Email verification and password-reset flows backed by transactional email delivery.
- Candidate PDF scorecards and downloadable analytics reports.

---

## Author

**Yash Saxena**  
B.Tech – Information Technology  
GitHub: [https://github.com/Yashsaxena27](https://github.com/Yashsaxena27)
