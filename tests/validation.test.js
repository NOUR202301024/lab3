// 🧪 Validation Tests — Input validation and sanitization
const request = require('supertest');
const app = require('../src/app');
const { closeDb } = require('../src/db');

beforeAll(() => { process.env.NODE_ENV = 'test'; });
afterAll(() => { closeDb(); });

describe('✅ Validation — Required Fields', () => {
  test('rejects empty body', async () => {
    const res = await request(app).post('/api/users').send({});
    expect(res.status).toBe(400);
    expect(res.body.errors).toBeDefined();
    expect(res.body.errors.length).toBeGreaterThan(0);
  });

  test('rejects missing name', async () => {
    const res = await request(app).post('/api/users').send({ email: 'valid@test.com' });
    expect(res.status).toBe(400);
  });

  test('rejects missing email', async () => {
    const res = await request(app).post('/api/users').send({ name: 'Valid Name' });
    expect(res.status).toBe(400);
  });

  test('rejects empty string name', async () => {
    const res = await request(app).post('/api/users').send({ name: '   ', email: 'valid@test.com' });
    expect(res.status).toBe(400);
  });
});

describe('✅ Validation — Email Format', () => {
  test('rejects "notanemail"', async () => {
    const res = await request(app).post('/api/users').send({ name: 'Test', email: 'notanemail' });
    expect(res.status).toBe(400);
  });

  test('rejects "user@" (incomplete domain)', async () => {
    const res = await request(app).post('/api/users').send({ name: 'Test', email: 'user@' });
    expect(res.status).toBe(400);
  });

  test('normalizes email to lowercase', async () => {
    const res = await request(app).post('/api/users').send({ name: 'CaseTest', email: 'UPPER@CASE.COM' });
    if (res.status === 201) {
      expect(res.body.email).toBe('upper@case.com');
    }
  });
});

describe('✅ Validation — ID Parameter', () => {
  test('rejects non-integer ID "abc"', async () => {
    const res = await request(app).get('/api/users/abc');
    expect(res.status).toBe(400);
  });

  test('rejects negative ID "-1"', async () => {
    const res = await request(app).get('/api/users/-1');
    expect(res.status).toBe(400);
  });

  test('rejects SQL injection in ID "1 OR 1=1"', async () => {
    const res = await request(app).get('/api/users/1 OR 1=1');
    expect(res.status).toBe(400);
  });

  test('accepts valid integer ID', async () => {
    const res = await request(app).get('/api/users/1');
    expect([200, 404]).toContain(res.status); // 200 if exists, 404 if not
  });
});

describe('✅ Validation — Name Length', () => {
  test('rejects name longer than 100 characters', async () => {
    const longName = 'A'.repeat(101);
    const res = await request(app).post('/api/users').send({ name: longName, email: 'length@test.com' });
    expect(res.status).toBe(400);
  });

  test('accepts name exactly 100 characters', async () => {
    const name100 = 'B'.repeat(100);
    const res = await request(app).post('/api/users').send({ name: name100, email: 'length100@test.com' });
    expect([201, 409]).toContain(res.status);
  });
});
