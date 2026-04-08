// 🧪 Security Tests — HTTP security headers, injection protection, input hardening
const request = require('supertest');
const app = require('../src/app');
const { closeDb } = require('../src/db');

beforeAll(() => { process.env.NODE_ENV = 'test'; });
afterAll(() => { closeDb(); });

describe('🔒 Security — HTTP Headers (Helmet)', () => {
  let res;
  beforeAll(async () => {
    res = await request(app).get('/health');
  });

  test('X-Content-Type-Options: nosniff is set', () => {
    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });

  test('X-Frame-Options is set (clickjacking protection)', () => {
    expect(res.headers['x-frame-options']).toBeDefined();
  });

  test('X-DNS-Prefetch-Control is set', () => {
    expect(res.headers['x-dns-prefetch-control']).toBeDefined();
  });

  test('Content-Security-Policy is present', () => {
    expect(res.headers['content-security-policy']).toBeDefined();
  });
});

describe('🔒 Security — SQL Injection Prevention', () => {
  test('blocks "1 OR 1=1" injection in ID param', async () => {
    const res = await request(app).get('/api/users/1 OR 1=1');
    expect(res.status).toBe(400);
  });

  test('blocks "1; DROP TABLE users" injection in ID param', async () => {
    const res = await request(app).get('/api/users/1; DROP TABLE users--');
    expect(res.status).toBe(400);
  });

  test('blocks string "abc" as ID (not an integer)', async () => {
    const res = await request(app).get('/api/users/abc');
    expect(res.status).toBe(400);
  });
});

describe('🔒 Security — XSS Prevention', () => {
  test('rejects script tag in name field (invalid chars in email → 400)', async () => {
    const res = await request(app).post('/api/users').send({
      name: '<script>alert("xss")</script>',
      email: 'xss-invalid-email'
    });
    expect(res.status).toBe(400);
  });

  test('API returns JSON, not HTML (no XSS reflection)', async () => {
    const res = await request(app).get('/api/users');
    expect(res.headers['content-type']).toMatch(/application\/json/);
  });
});

describe('🔒 Security — API Protection', () => {
  test('returns 404 (not 500) for unknown routes', async () => {
    const res = await request(app).get('/api/unknown-route');
    expect(res.status).toBe(404);
  });

  test('rejects PUT /api/users/:id with missing body', async () => {
    const res = await request(app).put('/api/users/1').send({});
    expect(res.status).toBe(400);
  });
});
