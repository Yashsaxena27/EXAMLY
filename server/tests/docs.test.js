import { describe, expect, it } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';

describe('OpenAPI 3.x & Swagger UI Documentation', () => {
  it('serves the OpenAPI 3.0.3 specification JSON with all core endpoints documented', async () => {
    const res = await request(app).get('/api/docs.json');
    expect(res.status).toBe(200);
    expect(res.body.openapi).toBe('3.0.3');
    expect(res.body.info.title).toBe('EXAMLY API');

    const documentedPaths = Object.keys(res.body.paths || {});
    for (const expectedPath of [
      '/api/health',
      '/api/auth/csrf',
      '/api/auth/register',
      '/api/auth/login',
      '/api/auth/logout',
      '/api/auth/me',
      '/api/exams/start',
      '/api/exams/active',
      '/api/exams/{attemptId}',
      '/api/exams/{attemptId}/answers',
      '/api/exams/{attemptId}/submit',
      '/api/exams/{attemptId}/result',
      '/api/history',
      '/api/history/analytics',
      '/api/admin/dashboard',
      '/api/admin/analytics/overview',
      '/api/admin/analytics/categories',
      '/api/admin/analytics/attempts',
      '/api/admin/questions',
      '/api/admin/questions/{id}',
      '/api/admin/audit-logs',
    ]) {
      expect(documentedPaths).toContain(expectedPath);
    }

    const serialized = JSON.stringify(res.body);
    expect(serialized).not.toContain('mongodb+srv://');
    expect(serialized).not.toContain('examlyadmin');
  });

  it('serves Swagger UI assets at /api/docs', async () => {
    const htmlRes = await request(app).get('/api/docs/');
    expect(htmlRes.status).toBe(200);
    expect(htmlRes.headers['content-type']).toMatch(/text\/html/);
    expect(htmlRes.text).toContain('EXAMLY API Documentation');

    const initJsRes = await request(app).get('/api/docs/swagger-ui-init.js');
    expect(initJsRes.status).toBe(200);
  });
});
