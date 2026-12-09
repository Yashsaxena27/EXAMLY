# EXAMLY Deployment Guide (Render + MongoDB Atlas)

## Single-Origin Production Architecture

Configured via [render.yaml](../render.yaml):
- **Build Command:** `npm --prefix client ci --include=dev && npm --prefix server ci --omit=dev && npm run build`
- **Start Command:** `npm start`
- **Health Check Path:** `/api/health`

When `NODE_ENV=production`, Express validates required configuration (`JWT_SECRET >= 32 chars`, `MONGODB_URI`), connects to MongoDB Atlas, syncs Mongoose indexes, serves `/api/*`, and serves the Vite SPA from `client/dist/`.

## Required Environment Variables

| Variable | Notes |
| --- | --- |
| `NODE_ENV` | `production` |
| `PORT` | Assigned by Render (`10000` in `render.yaml`) |
| `SERVE_CLIENT` | `true` (serves `client/dist/` from Express; enabled automatically in `production` unless `false`) |
| `MONGODB_URI` | Atlas SRV URI scoped to the `examly` database |
| `MONGODB_DNS_SERVERS` | Optional; leave unset in Render/Linux production unless custom DNS is required |
| `JWT_SECRET` | Random secret `>= 32` characters (`generateValue: true` in `render.yaml`) |
| `JWT_EXPIRES_IN` | `1d` |
| `CLIENT_URL` | Exact deployed origin (e.g., `https://examly.onrender.com`) |
| `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Used when running `seed:admin` (`ADMIN_PASSWORD >= 8` chars) |

## MongoDB Atlas Permissions & Network Access

1. **Database User (Least Privilege):** Create a dedicated database user with `readWrite` permissions scoped exclusively to the `examly` database (do not grant `atlasAdmin`).
2. **Network Access:** Add Render's outbound IP ranges (or your fixed NAT/egress IPs) and local developer IPs to the Atlas IP Access List.
3. **Database Seeding (Post-Provisioning):**

```bash
npm --prefix server run seed:questions
# or for school-level sample MCQs:
# npm --prefix server run seed:school
npm --prefix server run seed:admin
```

`seed:questions` is idempotent and preserves administrator-created or modified questions.
