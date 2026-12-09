# OWASP Control Matrix

> This matrix maps EXAMLY's implemented security controls to OWASP ASVS 5.0.0 control areas and OWASP API Security Top 10 2023 risk categories as an engineering verification framework. It is not a compliance certification.

## OWASP API Security Top 10 (2023) Mapping

| OWASP API Risk Area | EXAMLY Implementation | Test Verification |
| --- | --- | --- |
| Broken Object Level Authorization (API1:2023) | `examService` verifies `attempt.userId === req.user._id` on all read, answer, submit, and result paths; `getStudentHistory` & `getStudentPerformanceAnalytics` scope queries to `req.user._id` | [exam.test.js](../server/tests/exam.test.js), [security.test.js](../server/tests/security.test.js), [analytics.test.js](../server/tests/analytics.test.js) |
| Broken Authentication (API2:2023) | `bcrypt` cost 12, `HS256`-pinned JWT in `HttpOnly`/`SameSite=Lax` cookie, generic login failure message, `loginLimiter` (`15/15m`), `registerLimiter` (`20/1h`) | [auth.test.js](../server/tests/auth.test.js), [security.test.js](../server/tests/security.test.js) |
| Broken Object Property Level Authorization (API3:2023) | Explicit Zod field parsing, hardcoded `role: 'student'` on registration, explicit `allowedFields` allowlist on `updateQuestion`, response serializers (`serializeActiveAttempt`, `serializeUser`) stripping `correctOptionIndex`, `explanation`, `password` | [exam.test.js](../server/tests/exam.test.js), [security.test.js](../server/tests/security.test.js) |
| Unrestricted Resource Consumption (API4:2023) | `100kb` JSON/urlencoded body limit, bounded pagination (`limit <= 50` or `100`), route-specific rate limiters (`examStartLimiter`, `examAnswerLimiter`, `examSubmitLimiter`, `adminMutationLimiter`) | [security.test.js](../server/tests/security.test.js), [loadBenchmark.mjs](../server/tests/loadBenchmark.mjs) |
| Broken Function Level Authorization (API5:2023) | `requireAdmin` middleware applied to `/api/admin/*` router (`dashboard`, `questions`, `analytics/*`, `audit-logs`) | [auth.test.js](../server/tests/auth.test.js), [security.test.js](../server/tests/security.test.js), [analytics.test.js](../server/tests/analytics.test.js) |
| Unrestricted Access to Sensitive Business Flows (API6:2023) | Partial unique index (`status: 'in_progress'`) limiting 1 active exam per student, server-authoritative `expiresAt`, CAS finalization (`__v`), `examStartLimiter` | [exam.test.js](../server/tests/exam.test.js), [performance.test.js](../server/tests/performance.test.js) |
| Server-Side Request Forgery (API7:2023) | Backend performs no user-supplied outbound HTTP fetches; `MONGODB_DNS_SERVERS` strictly validates IP addresses only | [db.js](../server/src/config/db.js) |
| Security Misconfiguration (API8:2023) | Explicit Helmet CSP & headers, `x-powered-by` disabled, non-wildcard CORS origin callback, production `JWT_SECRET` (`>=32` chars) & `MONGODB_URI` startup checks, masked production `500` errors | [security.test.js](../server/tests/security.test.js) |
| Improper Inventory Management (API9:2023) | Single `/api` router surface, OpenAPI 3.0.3 spec (`/api/docs.json`) & Swagger UI (`/api/docs`), JSON `404` handler for unknown `/api/*` paths | [docs.test.js](../server/tests/docs.test.js), [security.test.js](../server/tests/security.test.js) |
| Unsafe Consumption of APIs (API10:2023) | Strict schema validation on all external inputs, bounded search regex escaping, safe `X-Request-ID` regex enforcement | [security.test.js](../server/tests/security.test.js), [audit.test.js](../server/tests/audit.test.js) |

## OWASP ASVS 5.0.0 Control Area Mapping

| ASVS 5.0.0 Control Area | EXAMLY Controls | Verification Evidence |
| --- | --- | --- |
| **Authentication** | `bcrypt` cost 12 password hashing, bounded password input lengths, generic auth error messages, rate-limited login/register | [auth.test.js](../server/tests/auth.test.js), [security.test.js](../server/tests/security.test.js) |
| **Session Management** | `HttpOnly` + `SameSite=Lax` + `Secure` (prod) JWT cookies, `HS256` algorithm pinning, explicit expiration & cookie clearing on logout | [auth.test.js](../server/tests/auth.test.js), [security.test.js](../server/tests/security.test.js) |
| **Access Control** | Middleware `authenticate` + `requireAdmin`, per-object `attempt.userId` ownership enforcement, CSRF Origin/Fetch-Metadata/Double-Submit verification | [security.test.js](../server/tests/security.test.js), [examly.spec.js](../e2e/examly.spec.js) |
| **Validation, Sanitization & Encoding** | Strict Zod schemas rejecting NoSQL operator objects, `validateObjectId` parameter checks, regex escaping & length bounds | [security.test.js](../server/tests/security.test.js) |
| **Error Handling, Logging & Auditing** | Append-only `AuditLog` covering 12 security/lifecycle events, metadata secret redaction, `X-Request-ID` correlation, production stack-trace suppression | [audit.test.js](../server/tests/audit.test.js), [security.test.js](../server/tests/security.test.js) |
| **Configuration & HTTP Security** | Helmet CSP, restricted CORS callback, `trust proxy`, `100kb` payload limit, OpenAPI documentation without secret examples | [security.test.js](../server/tests/security.test.js), [docs.test.js](../server/tests/docs.test.js) |
