# EXAMLY API Documentation

## Interactive OpenAPI 3.0.3 Endpoints

- **Swagger UI:** `GET /api/docs`
- **Raw OpenAPI JSON:** `GET /api/docs.json`
- **Specification Source:** [server/src/docs/openapi.js](../server/src/docs/openapi.js)

## Authentication & Security Conventions

- **Session Cookie:** `examly_token` (`HttpOnly`, `SameSite=Lax`, `Secure` in production, `HS256` JWT).
- **CSRF Protection:** State-changing requests (`POST`, `PUT`, `PATCH`, `DELETE`) enforce Fetch-Metadata (`Sec-Fetch-Site`), `Origin`/`Referer` allowlists, non-form `Content-Type`, and `X-CSRF-Token` matching the `examly_csrf` cookie for browser sessions.
- **Request Correlation:** Every response includes `X-Request-ID`. Error responses return `{ status: "error", message, requestId, details? }`.

## Endpoint Summary

| Area | Method & Path | Auth | Rate Limit |
| --- | --- | --- | --- |
| Health | `GET /api/health` | Public | Global API (`300/15m`) |
| Docs | `GET /api/docs`, `GET /api/docs.json` | Public | Global API (`300/15m`) |
| Auth | `GET /api/auth/csrf` | Public | Global API |
| Auth | `POST /api/auth/register` | Public | `20/1h` per IP |
| Auth | `POST /api/auth/login` | Public | `15/15m` failed attempts |
| Auth | `POST /api/auth/logout` | Public | Global API |
| Auth | `GET /api/auth/me` | Authenticated | Global API |
| Exams | `POST /api/exams/start` | Authenticated | `20/15m` per user |
| Exams | `GET /api/exams/active` | Authenticated | Global API |
| Exams | `GET /api/exams/:attemptId` | Owner | Global API |
| Exams | `PATCH /api/exams/:attemptId/answers` | Owner | `180/10m` per user |
| Exams | `POST /api/exams/:attemptId/submit` | Owner | `15/15m` per user |
| Exams | `GET /api/exams/:attemptId/result` | Owner (submitted) | Global API |
| History | `GET /api/history` | Authenticated | Global API |
| Student Analytics | `GET /api/history/analytics` | Authenticated | Global API |
| Admin Dashboard | `GET /api/admin/dashboard` | Admin | Global API |
| Admin Analytics | `GET /api/admin/analytics/overview` | Admin | Global API |
| Admin Analytics | `GET /api/admin/analytics/categories` | Admin | Global API |
| Admin Analytics | `GET /api/admin/analytics/attempts` | Admin | Global API |
| Admin Questions | `GET /api/admin/questions` | Admin | Global API |
| Admin Questions | `POST /api/admin/questions` | Admin | `60/15m` per admin |
| Admin Questions | `PATCH /api/admin/questions/:id` | Admin | `60/15m` per admin |
| Admin Questions | `DELETE /api/admin/questions/:id` | Admin | `60/15m` per admin |
| Admin Audit | `GET /api/admin/audit-logs` | Admin | Global API |
