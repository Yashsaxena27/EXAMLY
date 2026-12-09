# EXAMLY

EXAMLY is a security-hardened, auditable Online Examination Platform built with the MERN stack (MongoDB, Express.js, React, Node.js). It provides role-based student and administrator workflows, server-authoritative timed exams, atomic answer persistence, append-only security audit logging, database-backed analytics, and OpenAPI 3.0.3 documentation.

## Key Capabilities

- **Cookie-Based Authentication & CSRF Defense:** `HS256` JWTs in `HttpOnly`, `SameSite=Lax` cookies (`Secure` in production), `bcrypt` (`cost = 12`), Fetch-Metadata + Origin allowlist + double-submit `X-CSRF-Token` validation.
- **Role & Object-Level Authorization:** Student and Admin RBAC (`authenticate`, `requireAdmin`), strict per-attempt ownership checks, Zod payload validation, and explicit field allowlists.
- **Server-Authoritative Timed Exams:** 10 unique questions balanced across 8 categories (60+ question catalog) snapshotted per `Attempt` with server `startedAt`/`expiresAt`, pre-submission answer-key isolation, and atomic compare-and-swap finalization.
- **Security Auditability & Request Correlation:** Append-only `AuditLog` (`GET /api/admin/audit-logs`) recording 12 security/lifecycle events with secret redaction and `X-Request-ID` correlation.
- **Database-Backed Analytics:** Admin overview, category/difficulty performance, and attempt trends (`/api/admin/analytics/*`), plus student-scoped score history and topic strengths/weaknesses (`/api/history/analytics`).
- **OpenAPI & Automated CI:** Interactive Swagger UI at `/api/docs` (`/api/docs.json` spec) and GitHub Actions CI (`.github/workflows/ci.yml`) running syntax checks, Vitest, Vite build, Playwright E2E, and `npm audit`.

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Database Design](docs/DATABASE_DESIGN.md)
- [API Documentation](docs/API_DOCUMENTATION.md) (plus live Swagger UI at `/api/docs`)
- [Security Architecture](docs/SECURITY.md)
- [Threat Model](docs/THREAT_MODEL.md)
- [OWASP Control Matrix](docs/OWASP_CONTROL_MATRIX.md)
- [Audit Logging](docs/AUDIT_LOGGING.md)
- [Performance Report](docs/PERFORMANCE_REPORT.md)
- [Testing Guide](docs/TESTING.md)
- [Deployment Guide](docs/DEPLOYMENT.md)

## Quick Start

```bash
npm run install:all
cp server/.env.example server/.env
# Fill MONGODB_URI, JWT_SECRET (>=32 chars), ADMIN_EMAIL, ADMIN_PASSWORD in server/.env
# Optional on Windows if local DNS fails SRV lookup: MONGODB_DNS_SERVERS=8.8.8.8,8.8.4.4

npm --prefix server run seed:questions
npm --prefix server run seed:admin
npm run dev
```

## Verification Commands

```bash
npm test              # Backend Vitest + Supertest suite (36 tests)
npm run build         # Frontend Vite production build
npm run test:e2e      # Playwright Chromium E2E suite (3 tests)
npm audit             # Dependency vulnerability check
```
