# EXAMLY Audit Logging & Request Correlation

## Architecture

Security and lifecycle observability is implemented via:

- **Model:** [AuditLog.js](../server/src/models/AuditLog.js) (`auditlogs` collection)
- **Service:** [auditService.js](../server/src/services/auditService.js) (`recordAuditEvent`, `queryAuditLogs`)
- **Correlation Middleware:** [requestContext.js](../server/src/middleware/requestContext.js)
- **Admin Query Endpoint:** `GET /api/admin/audit-logs`

## Recorded Event Types

| Event Type | Trigger | Outcome |
| --- | --- | --- |
| `USER_REGISTERED` | New student account created | `success` |
| `LOGIN_SUCCESS` | Valid credentials authenticated | `success` |
| `LOGIN_FAILURE` | Unknown email or incorrect password | `failure` |
| `LOGOUT` | Session cleared via `/api/auth/logout` | `success` |
| `ADMIN_QUESTION_CREATED` | Admin created a question | `success` |
| `ADMIN_QUESTION_UPDATED` | Admin modified a question | `success` |
| `ADMIN_QUESTION_DELETED` | Admin deleted a question | `success` |
| `EXAM_STARTED` | New 10-question attempt created | `success` |
| `EXAM_SUBMITTED` | Student submitted an active attempt | `success` |
| `EXAM_AUTO_SUBMITTED` | Expired attempt auto-finalized by server | `success` |
| `ACCESS_DENIED` | Admin route check, BOLA mismatch, or CSRF check blocked | `denied` |
| `SECURITY_VALIDATION_FAILURE` | Zod schema or ObjectId parameter validation failed | `failure` |

## Sensitive Data Redaction & Immutability

- `sanitizeMetadataValue` recursively strips sensitive keys (`password`, `token`, `jwt`, `cookie`, `authorization`, `secret`, `mongodb_uri`, `correctoptionindex`, `explanation`, `examly_token`, `examly_csrf`, `x-csrf-token`) and bounds string/array sizes.
- `AuditLog` pre-hooks throw on `updateOne`, `updateMany`, `findOneAndUpdate`, `replaceOne`, `deleteOne`, `deleteMany`, and `findOneAndDelete`.
- No API route exposes update or delete operations for audit logs.

## Failure Strategy

`recordAuditEvent` uses a **fail-open with structured fallback logging** strategy:
- If `AuditLog.create()` fails (e.g., transient DB write outage), the failure is caught and emitted as structured JSON (`event: "audit_log_write_failed"`, `eventType`, `action`, `requestId`, `errorName`, `errorMessage`) to stderr.
- A completed sensitive operation (such as `EXAM_SUBMITTED` or `USER_REGISTERED`) is **not** falsely reported as failed to the caller when only audit persistence fails.

## Request Correlation (`X-Request-ID`)

- `requestContext` validates incoming `X-Request-ID` headers against `/^[a-zA-Z0-9._-]{8,64}$/` or generates a fresh `crypto.randomUUID()`.
- Echoes `X-Request-ID` in response headers, records it in every `AuditLog` entry, emits structured JSON request logs, and returns `requestId` in `errorHandler` JSON responses.
