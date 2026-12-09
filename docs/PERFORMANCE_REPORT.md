# EXAMLY Performance & Concurrency Report

## Query & Indexing Optimizations

1. **Lean Projections on List & Analytics Queries:**
   - `getStudentHistory`, `getAdminDashboard`, `getAdminAttemptAnalytics`, and `getStudentPerformanceAnalytics` project only required metadata and `questions.questionId` (instead of fetching full 10-question snapshot text/options/explanations for list views), using `.lean()` to skip Mongoose hydration.
   - `authenticate` uses `User.findById(decoded.sub).lean()` on every authenticated request.
2. **Compound & Partial Indexes:**
   - `Attempt`: `{ userId: 1 }` partial unique (`status: 'in_progress'`), `{ userId: 1, createdAt: -1 }`, `{ status: 1, submittedAt: -1 }`, `{ userId: 1, status: 1, submittedAt: -1 }`.
   - `Question`: `{ isActive: 1, category: 1 }`, `{ createdAt: -1 }`, `{ seedKey: 1 }` (`unique: true, sparse: true`).
   - `AuditLog`: `{ timestamp: -1 }`, `{ eventType: 1, timestamp: -1 }`, `{ action: 1, timestamp: -1 }`, `{ actorId: 1, timestamp: -1 }`.
   - `User`: `{ email: 1 }` (`unique: true`), `{ role: 1 }`.

## Controlled Local Load Benchmark Results

**Command:** `node server/tests/loadBenchmark.mjs`
**Environment:** Isolated local Node.js v22.23.1 HTTP server + `mongodb-memory-server` (non-production test dataset; 60 seeded questions, 20 simulated students, 1 admin).

| Stage | Requests | Throughput (req/s) | Median (ms) | p95 (ms) | Error Rate |
| --- | ---: | ---: | ---: | ---: | ---: |
| `GET /api/health` (concurrency 20) | 100 | 1362.67 | 11.31 | 19.74 | 0% |
| `POST /api/exams/start` (20 concurrent students) | 20 | 158.20 | 106.15 | 125.40 | 0% |
| `PATCH /api/exams/:id/answers` (200 concurrent saves) | 200 | 361.57 | 437.60 | 541.75 | 0% |
| `POST /api/exams/:id/submit` (20 concurrent submits) | 20 | 398.72 | 47.25 | 49.28 | 0% |
| `GET /api/admin/analytics/overview` (20 concurrent) | 20 | 227.35 | 70.92 | 86.59 | 0% |

**Post-Benchmark Database Invariants:**
- `totalSubmitted`: `20`
- `totalInProgress`: `0`

## Concurrency Reliability Verification

Automated integration tests in [performance.test.js](../server/tests/performance.test.js) verify:
- 20 parallel `POST /api/exams/start` calls for one student yield exactly 1 active `Attempt` document.
- 10 concurrent `PATCH /api/exams/:id/answers` calls across distinct questions persist all 10 selections cleanly (`score = 10`).
- 15 parallel `POST /api/exams/:id/submit` calls yield exactly 1 `200 OK` response and 14 `409 Conflict` responses with exact server-side scoring.

## Limitations

- Measurements reflect local loopback + `mongodb-memory-server` latency and do not include WAN network round-trip latency to MongoDB Atlas or TLS termination overhead on Render.
- No destructive load tests were run against live Atlas or production.
