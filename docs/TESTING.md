# EXAMLY Testing & Verification Guide

## Automated Test Suites

### 1. Backend Integration, Security, Audit, Analytics & Concurrency Suite (Vitest + Supertest)

Runs against isolated `mongodb-memory-server` instances:

```bash
npm test
```

**Test Suites (`server/tests/`):**
- [auth.test.js](../server/tests/auth.test.js) (4 tests): Registration, HTTP-only cookies, bcrypt hashing, role forcing, login error consistency, admin RBAC.
- [exam.test.js](../server/tests/exam.test.js) (6 tests): 10-question start/resume, answer-key isolation, timer persistence, auto-expiry, atomic submission race protection, snapshot preservation, category/difficulty balance.
- [admin.test.js](../server/tests/admin.test.js) (3 tests): 60-question idempotent seeding, malformed seed rejection, admin CRUD & dashboard stats.
- [security.test.js](../server/tests/security.test.js) (13 tests): Tampered/expired/`alg:none` JWT rejection, BFLA, BOLA/IDOR, mass assignment, NoSQL injection, CSRF (`Origin`, `null`, `Sec-Fetch-Site`, form content-type, double-submit token), CORS origin allowlist, rate limiting (`429`), security headers, `100kb` payload limit, prod `500` masking.
- [audit.test.js](../server/tests/audit.test.js) (3 tests): All 12 `AuditLog` event types, secret redaction, append-only immutability, `X-Request-ID` correlation, fail-open logging.
- [analytics.test.js](../server/tests/analytics.test.js) (2 tests): Admin analytics aggregations, snapshot immutability, student-scoped performance insights.
- [performance.test.js](../server/tests/performance.test.js) (3 tests): 20x parallel start, 10x concurrent answer updates, 15x parallel submit races.
- [docs.test.js](../server/tests/docs.test.js) (2 tests): OpenAPI 3.0.3 JSON completeness and Swagger UI serving.

### 2. End-to-End Browser Suite (Playwright + Chromium)

Builds the frontend bundle and tests real browser workflows served by Express (`SERVE_CLIENT=true`):

```bash
npm run build
npm run test:e2e
```

Covers [examly.spec.js](../e2e/examly.spec.js) (3 tests): student registration, exam lifecycle, answer isolation, timer persistence across reload, mobile viewport, result review, history, ownership/role enforcement, auto-submission, and admin CRUD.

### 3. Controlled Performance Benchmark

```bash
node server/tests/loadBenchmark.mjs
```

### 4. Dependency Vulnerability Audit

```bash
npm audit
npm --prefix client audit
npm --prefix server audit
```

## Manual & Environment Verification Checks

1. **Syntax verification:** `node --check` on all `server/src/**/*.js` files.
2. **Atlas DNS resolution:** Verified `MONGODB_DNS_SERVERS=8.8.8.8,8.8.4.4` resolves Atlas SRV records (`_mongodb._tcp.cluster0.c6zxekv.mongodb.net`) on Windows where default local DNS (`127.0.0.1`) returns `querySrv ECONNREFUSED`.
3. **Atlas IP Access List check:** Live Atlas connection currently depends on the caller's IP being whitelisted in MongoDB Atlas Network Access (blocked by TLS Alert 80 when IP is not whitelisted).
