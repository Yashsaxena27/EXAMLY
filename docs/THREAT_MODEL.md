# EXAMLY Threat Model

## Assets

1. **User Credentials:** Email addresses and `bcrypt` password hashes.
2. **Authentication Sessions:** `examly_token` (`HttpOnly` JWT) and `examly_csrf` tokens.
3. **Question Answer Keys & Explanations:** `correctOptionIndex` and `explanation` in `Question` and `Attempt` snapshots.
4. **Examination Attempts & Integrity:** `startedAt`, `expiresAt`, `status`, and per-question answers.
5. **Student Results & History:** Scores, percentages, and personal topic analytics.
6. **Administrative Operations & Audit Logs:** Question bank CRUD, analytics, and append-only `AuditLog` trail.

## Threat Actors

- **Unauthenticated Attacker:** Internet caller with no valid session.
- **Malicious Authenticated Student:** Registered student attempting horizontal privilege escalation (IDOR/BOLA), cheating, or admin access.
- **Compromised Student Account:** Attacker possessing a valid student session via credential reuse or cross-site vectors.
- **Unauthorized Administrator Access:** Attempts to self-escalate to `admin` or invoke admin APIs without `role === 'admin'`.

## Threat Analysis & Mitigations (STRIDE)

| Category | Threat & Attack Scenario | Existing Mitigation | Automated Test Evidence | Remaining Limitations |
| --- | --- | --- | --- | --- |
| **Spoofing** | Forged or `alg:none` JWT cookies; credential brute force; user enumeration via login errors | `HS256`-pinned `jwt.verify`, `bcrypt` cost 12, `loginLimiter` (`15/15m`), generic `401` login message | [auth.test.js](../server/tests/auth.test.js), [security.test.js](../server/tests/security.test.js) | No multi-factor authentication (MFA) or token revocation blacklist before JWT expiry |
| **Tampering** | Modifying exam timer, injecting `score: 10`, duplicate submission race, altering audit logs | Server-persisted `expiresAt`, `finalizeAttemptAtomic` CAS (`__v`), Zod field stripping, `AuditLog` mutation hooks | [exam.test.js](../server/tests/exam.test.js), [audit.test.js](../server/tests/audit.test.js), [performance.test.js](../server/tests/performance.test.js) | Relies on server clock monotonicity; no cryptographic hash chaining across audit documents |
| **Information Disclosure** | Answer-key leakage before submission; BOLA reading another student's attempt/result; stack trace or password leaks | `serializeActiveAttempt` omits answer keys; ownership check (`403`); `select: false` on password; prod `500` masking | [exam.test.js](../server/tests/exam.test.js), [security.test.js](../server/tests/security.test.js) | Question bank `seed`/admin endpoints return full questions to admins by design |
| **Denial of Service** | Start/submit flooding, oversized JSON payloads, unbounded pagination, ReDoS via search regex | Route-specific rate limiters, `100kb` body cap, bounded `limit` (`<=50/100`), escaped/bounded `$regex` | [security.test.js](../server/tests/security.test.js), [loadBenchmark.mjs](../server/tests/loadBenchmark.mjs) | In-memory rate limit store resets on restart and is per-instance (not shared across horizontal replicas) |
| **Privilege Escalation** | Self-assigning `role: "admin"` during registration; student calling `/api/admin/*`; cross-site CSRF admin/student actions | Hardcoded `role: 'student'` on register, `requireAdmin` middleware, Origin + Fetch-Metadata + CSRF double-submit token | [auth.test.js](../server/tests/auth.test.js), [security.test.js](../server/tests/security.test.js) | No granular sub-admin permissions beyond `student` and `admin` |
| **Repudiation** | Disputing who created/deleted questions, started/submitted exams, or triggered access denials | Append-only `AuditLog` with `actorId`, `eventType`, `timestamp`, and `X-Request-ID` correlation | [audit.test.js](../server/tests/audit.test.js) | Fail-open strategy logs to stderr if DB write fails rather than blocking operations |
