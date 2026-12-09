# EXAMLY Security Architecture & Hardening

## Implemented Controls

1. **Authentication & Session Management**
   - Passwords hashed with `bcrypt` (`cost = 12`) via Mongoose pre-save hook; excluded from queries by default (`select: false`) and stripped in `toJSON` / `serializeUser`.
   - JWTs signed and verified explicitly with `HS256` (`algorithms: ['HS256']`), rejecting `alg: none` or asymmetric confusion.
   - Stored in `HttpOnly`, `SameSite=Lax` cookies (`Secure` when `NODE_ENV=production`).
   - Production startup fails fast if `JWT_SECRET` is missing or shorter than 32 characters.
   - Generic `401 Invalid email or password` responses prevent user enumeration.

2. **Authorization & Object Ownership**
   - Every protected route requires `authenticate`; admin routes require `requireAdmin` (`role === 'admin'`).
   - Registration always sets `role: 'student'` regardless of payload properties.
   - All `/api/exams/:attemptId*` routes verify `String(attempt.userId) === String(req.user._id)` before returning or modifying data, returning `403` and recording `ACCESS_DENIED` on mismatch.

3. **Input Validation & NoSQL Injection Prevention**
   - Zod schemas validate request bodies (`registerSchema`, `loginSchema`, `saveAnswerSchema`, `createQuestionSchema`, `updateQuestionSchema`), enforcing primitive types and bounded lengths.
   - `validateObjectId` middleware validates `:id` and `:attemptId` parameters before database queries.
   - Query filters (`listQuestions`, `queryAuditLogs`) verify string types before building filters and escape regex metacharacters with bounded search length (`<= 200` chars).

4. **CSRF Defense in Depth**
   - `createCsrfProtection` (`server/src/middleware/csrf.js`) protects state-changing `/api` endpoints (`POST`, `PUT`, `PATCH`, `DELETE`):
     - Blocks `Sec-Fetch-Site: cross-site`.
     - Rejects simple HTML form content types (`application/x-www-form-urlencoded`, `multipart/form-data`, `text/plain`).
     - Enforces `Origin` / `Referer` allowlist matching `CLIENT_URL` or the server's own origin (rejecting `'null'` and unknown origins).
     - Enforces double-submit `X-CSRF-Token` matching the `examly_csrf` cookie on browser requests with an active session.

5. **Rate Limiting & Resource Bounds**
   - Global API limiter (`300/15m`), registration (`20/1h`), failed logins (`15/15m`), exam start (`20/15m`), answer saves (`180/10m`), exam submit (`15/15m`), and admin mutations (`60/15m`).
   - JSON/urlencoded body limit capped at `100kb`.
   - Pagination limits capped (`50` for history/attempts, `100` for admin questions/audit logs).

6. **Headers, CORS & Error Handling**
   - Helmet enabled with explicit Content-Security-Policy (`objectSrc: ['none']`, `frameAncestors: ['none']`) and `X-Powered-By` disabled.
   - Strict CORS origin callback matching configured origins only (`credentials: true`, no wildcard).
   - Production error handler suppresses internal error messages and stack traces on `5xx` responses while returning `requestId` for operator log correlation.

7. **MongoDB Atlas Least-Privilege Recommendations**
   - Use a dedicated Atlas database user scoped strictly to `readWrite` on the single `examly` database (never `atlasAdmin` or cluster-wide admin roles).
   - Restrict Atlas Network Access IP Access List to Render outbound IPs / specific developer IPs rather than `0.0.0.0/0` in production.
   - Never commit `.env` files, `MONGODB_URI`, or `JWT_SECRET` to version control.
