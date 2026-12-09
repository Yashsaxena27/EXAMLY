import http from 'node:http';
import { performance } from 'node:perf_hooks';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';
import Attempt from '../src/models/Attempt.js';
import Question from '../src/models/Question.js';
import User from '../src/models/User.js';
import AuditLog from '../src/models/AuditLog.js';
import { seedQuestions } from '../src/seeds/seedQuestions.js';
import { seedAdmin } from '../src/seeds/seedAdmin.js';

function percentile(sorted, p) {
  if (sorted.length === 0) return 0;
  const idx = Math.min(
    sorted.length - 1,
    Math.max(0, Math.ceil((p / 100) * sorted.length) - 1)
  );
  return Number(sorted[idx].toFixed(2));
}

async function timedFetch(url, options = {}) {
  const start = performance.now();
  const res = await fetch(url, options);
  await res.arrayBuffer();
  const durationMs = performance.now() - start;
  return { status: res.status, headers: res.headers, durationMs };
}

function extractCookie(setCookieHeader, name) {
  if (!setCookieHeader) return '';
  const items = Array.isArray(setCookieHeader) ? setCookieHeader : [setCookieHeader];
  for (const item of items) {
    const [pair] = item.split(';');
    const [k, ...rest] = pair.split('=');
    if (k.trim() === name) {
      return `${k.trim()}=${rest.join('=').trim()}`;
    }
  }
  return '';
}

async function runBenchmark() {
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = 'benchmark-only-jwt-secret-key-at-least-32-chars-long';
  process.env.JWT_EXPIRES_IN = '1d';

  const mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
  await Promise.all([
    User.syncIndexes(),
    Question.syncIndexes(),
    Attempt.syncIndexes(),
    AuditLog.syncIndexes(),
  ]);

  await seedQuestions();
  await seedAdmin({
    name: 'Bench Admin',
    email: 'bench.admin@example.com',
    password: 'BenchAdminPass123!',
  });

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    // Prepare 20 student sessions
    const studentCookies = [];
    for (let i = 0; i < 20; i += 1) {
      const reg = await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: `Bench Student ${i}`,
          email: `bench.student.${i}@example.com`,
          password: 'BenchPassword123!',
        }),
      });
      const setCookies = reg.headers.getSetCookie
        ? reg.headers.getSetCookie()
        : [reg.headers.get('set-cookie')].filter(Boolean);
      const authCookie = extractCookie(setCookies, 'examly_token');
      studentCookies.push(authCookie);
    }

    // Login admin
    const adminLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'bench.admin@example.com',
        password: 'BenchAdminPass123!',
      }),
    });
    const adminSetCookies = adminLogin.headers.getSetCookie
      ? adminLogin.headers.getSetCookie()
      : [adminLogin.headers.get('set-cookie')].filter(Boolean);
    const adminCookie = extractCookie(adminSetCookies, 'examly_token');

    const stages = [];

    // Stage 1: Health endpoint burst (100 requests, concurrency 20)
    const healthLatencies = [];
    let healthErrors = 0;
    const healthStart = performance.now();
    for (let round = 0; round < 5; round += 1) {
      const batch = await Promise.all(
        Array.from({ length: 20 }, () => timedFetch(`${baseUrl}/api/health`))
      );
      for (const r of batch) {
        healthLatencies.push(r.durationMs);
        if (r.status !== 200) healthErrors += 1;
      }
    }
    const healthElapsedSec = (performance.now() - healthStart) / 1000;
    healthLatencies.sort((a, b) => a - b);
    stages.push({
      stage: 'GET /api/health (100 reqs, concurrency 20)',
      requests: healthLatencies.length,
      throughputRps: Number((healthLatencies.length / healthElapsedSec).toFixed(2)),
      medianMs: percentile(healthLatencies, 50),
      p95Ms: percentile(healthLatencies, 95),
      errorRatePct: Number(((healthErrors / healthLatencies.length) * 100).toFixed(2)),
    });

    // Stage 2: 20 students concurrently starting exams
    const startLatencies = [];
    let startErrors = 0;
    const attempts = [];
    const startWall = performance.now();
    const startResults = await Promise.all(
      studentCookies.map(async (cookie) => {
        const t0 = performance.now();
        const res = await fetch(`${baseUrl}/api/exams/start`, {
          method: 'POST',
          headers: { Cookie: cookie },
        });
        const body = await res.json();
        return {
          status: res.status,
          durationMs: performance.now() - t0,
          attempt: body.attempt,
          cookie,
        };
      })
    );
    const startElapsedSec = (performance.now() - startWall) / 1000;
    for (const r of startResults) {
      startLatencies.push(r.durationMs);
      if (r.status !== 201) {
        startErrors += 1;
      } else {
        attempts.push({ cookie: r.cookie, attempt: r.attempt });
      }
    }
    startLatencies.sort((a, b) => a - b);
    stages.push({
      stage: 'POST /api/exams/start (20 concurrent students)',
      requests: startLatencies.length,
      throughputRps: Number((startLatencies.length / startElapsedSec).toFixed(2)),
      medianMs: percentile(startLatencies, 50),
      p95Ms: percentile(startLatencies, 95),
      errorRatePct: Number(((startErrors / startLatencies.length) * 100).toFixed(2)),
    });

    // Stage 3: 200 concurrent answer saves (10 questions x 20 students)
    const answerLatencies = [];
    let answerErrors = 0;
    const answerWall = performance.now();
    const answerTasks = [];
    for (const { cookie, attempt } of attempts) {
      for (const q of attempt.questions) {
        answerTasks.push(
          timedFetch(`${baseUrl}/api/exams/${attempt.id}/answers`, {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              Cookie: cookie,
            },
            body: JSON.stringify({
              questionId: q.questionId,
              selectedOptionIndex: 0,
            }),
          })
        );
      }
    }
    const answerResults = await Promise.all(answerTasks);
    const answerElapsedSec = (performance.now() - answerWall) / 1000;
    for (const r of answerResults) {
      answerLatencies.push(r.durationMs);
      if (r.status !== 200) answerErrors += 1;
    }
    answerLatencies.sort((a, b) => a - b);
    stages.push({
      stage: 'PATCH /api/exams/:id/answers (200 concurrent saves)',
      requests: answerLatencies.length,
      throughputRps: Number((answerLatencies.length / answerElapsedSec).toFixed(2)),
      medianMs: percentile(answerLatencies, 50),
      p95Ms: percentile(answerLatencies, 95),
      errorRatePct: Number(((answerErrors / answerLatencies.length) * 100).toFixed(2)),
    });

    // Stage 4: 20 concurrent exam submissions
    const submitLatencies = [];
    let submitErrors = 0;
    const submitWall = performance.now();
    const submitResults = await Promise.all(
      attempts.map(({ cookie, attempt }) =>
        timedFetch(`${baseUrl}/api/exams/${attempt.id}/submit`, {
          method: 'POST',
          headers: { Cookie: cookie },
        })
      )
    );
    const submitElapsedSec = (performance.now() - submitWall) / 1000;
    for (const r of submitResults) {
      submitLatencies.push(r.durationMs);
      if (r.status !== 200) submitErrors += 1;
    }
    submitLatencies.sort((a, b) => a - b);
    stages.push({
      stage: 'POST /api/exams/:id/submit (20 concurrent submits)',
      requests: submitLatencies.length,
      throughputRps: Number((submitLatencies.length / submitElapsedSec).toFixed(2)),
      medianMs: percentile(submitLatencies, 50),
      p95Ms: percentile(submitLatencies, 95),
      errorRatePct: Number(((submitErrors / submitLatencies.length) * 100).toFixed(2)),
    });

    // Stage 5: Admin analytics overview (20 concurrent reads)
    const analyticsLatencies = [];
    let analyticsErrors = 0;
    const analyticsWall = performance.now();
    const analyticsResults = await Promise.all(
      Array.from({ length: 20 }, () =>
        timedFetch(`${baseUrl}/api/admin/analytics/overview`, {
          headers: { Cookie: adminCookie },
        })
      )
    );
    const analyticsElapsedSec = (performance.now() - analyticsWall) / 1000;
    for (const r of analyticsResults) {
      analyticsLatencies.push(r.durationMs);
      if (r.status !== 200) analyticsErrors += 1;
    }
    analyticsLatencies.sort((a, b) => a - b);
    stages.push({
      stage: 'GET /api/admin/analytics/overview (20 concurrent)',
      requests: analyticsLatencies.length,
      throughputRps: Number((analyticsLatencies.length / analyticsElapsedSec).toFixed(2)),
      medianMs: percentile(analyticsLatencies, 50),
      p95Ms: percentile(analyticsLatencies, 95),
      errorRatePct: Number(((analyticsErrors / analyticsLatencies.length) * 100).toFixed(2)),
    });

    const totalSubmitted = await Attempt.countDocuments({ status: 'submitted' });
    const totalInProgress = await Attempt.countDocuments({ status: 'in_progress' });

    console.log(
      JSON.stringify(
        {
          environment: 'local-isolated-mongodb-memory-server',
          stages,
          invariants: {
            totalSubmitted,
            totalInProgress,
          },
        },
        null,
        2
      )
    );
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await mongoose.disconnect();
    await mongoServer.stop();
  }
}

runBenchmark().catch((error) => {
  console.error(error);
  process.exit(1);
});
