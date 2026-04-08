// 🧪 Integration Tests — Full API flow via HTTP (supertest)
const request = require('supertest');
const app = require('../src/app');
const { closeDb } = require('../src/db');

beforeAll(() => { process.env.NODE_ENV = 'test'; });
afterAll(() => { closeDb(); });

describe('🔗 Integration — Health Check', () => {
  test('GET /health returns 200 and OK status', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('OK');
  });
});

describe('🔗 Integration — Create User (POST /api/users)', () => {
  test('creates a user with valid data', async () => {
    const res = await request(app)
      .post('/api/users')
      .send({ name: 'Alice Smith', email: 'alice@integration.com' });
    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty('id');
    expect(res.body.name).toBe('Alice Smith');
  });

  test('rejects duplicate email with 409', async () => {
    await request(app).post('/api/users').send({ name: 'Alice', email: 'dup@integration.com' });
    const res = await request(app).post('/api/users').send({ name: 'Alice2', email: 'dup@integration.com' });
    expect(res.status).toBe(409);
  });

  test('rejects invalid email format with 400', async () => {
    const res = await request(app).post('/api/users').send({ name: 'Bob', email: 'not-an-email' });
    expect(res.status).toBe(400);
    expect(res.body.errors).toBeDefined();
  });
});

describe('🔗 Integration — Read Users (GET /api/users)', () => {
  test('returns an array of users', async () => {
    const res = await request(app).get('/api/users');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  test('returns 404 for non-existent user', async () => {
    const res = await request(app).get('/api/users/99999');
    expect(res.status).toBe(404);
  });
});

describe('🔗 Integration — Update User (PUT /api/users/:id)', () => {
  test('updates a user successfully', async () => {
    const create = await request(app).post('/api/users').send({ name: 'Charlie', email: 'charlie@integration.com' });
    const id = create.body.id;
    const res = await request(app).put(`/api/users/${id}`).send({ name: 'Charlie Updated', email: 'charlie.u@integration.com' });
    expect(res.status).toBe(200);
    expect(res.body.name).toBe('Charlie Updated');
  });
});

describe('🔗 Integration — Delete User (DELETE /api/users/:id)', () => {
  test('deletes a user successfully', async () => {
    const create = await request(app).post('/api/users').send({ name: 'Dave', email: 'dave@integration.com' });
    const id = create.body.id;
    const res = await request(app).delete(`/api/users/${id}`);
    expect(res.status).toBe(200);
    expect(res.body.message).toMatch(/deleted/i);
  });

  test('returns 404 when deleting non-existent user', async () => {
    const res = await request(app).delete('/api/users/99999');
    expect(res.status).toBe(404);
  });
});
