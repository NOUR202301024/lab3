// ERP Integration Tests — Users + Orders cross-module data flow
const request = require('supertest');
const app = require('../src/app');
const { closeDb } = require('../src/db');

beforeAll(() => { process.env.NODE_ENV = 'test'; });
afterAll(() => { closeDb(); });

let userId;

describe('ERP Integration — User Module Setup', () => {
  test('creates a user to act as customer in ERP system', async () => {
    const res = await request(app)
      .post('/api/users')
      .send({ name: 'ERP Customer', email: 'erp@company.com' });
    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty('id');
    userId = res.body.id;
  });
});

describe('ERP Integration — Orders Module (linked to Users)', () => {
  test('creates an order linked to an existing user', async () => {
    const res = await request(app)
      .post('/api/orders')
      .send({ user_id: userId, product: 'Laptop', quantity: 2 });
    expect(res.status).toBe(201);
    expect(res.body.user_id).toBe(userId);
    expect(res.body.product).toBe('Laptop');
    expect(res.body.status).toBe('pending');
  });

  test('rejects order for non-existent user', async () => {
    const res = await request(app)
      .post('/api/orders')
      .send({ user_id: 99999, product: 'Monitor', quantity: 1 });
    expect(res.status).toBe(404);
    expect(res.body.error).toMatch(/user not found/i);
  });

  test('rejects order with invalid quantity', async () => {
    const res = await request(app)
      .post('/api/orders')
      .send({ user_id: userId, product: 'Keyboard', quantity: 0 });
    expect(res.status).toBe(400);
  });

  test('rejects order with missing product', async () => {
    const res = await request(app)
      .post('/api/orders')
      .send({ user_id: userId, quantity: 1 });
    expect(res.status).toBe(400);
  });
});

describe('ERP Integration — Data Flow (Users → Orders JOIN)', () => {
  test('GET /api/orders returns orders with user name and email joined', async () => {
    const res = await request(app).get('/api/orders');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    const order = res.body.find(o => o.user_id === userId);
    expect(order).toBeDefined();
    expect(order.user_name).toBe('ERP Customer');
    expect(order.user_email).toBe('erp@company.com');
  });

  test('GET /api/orders/user/:userId returns only that user orders', async () => {
    const res = await request(app).get(`/api/orders/user/${userId}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    res.body.forEach(order => {
      expect(order.user_id).toBe(userId);
    });
  });
});

describe('ERP Integration — Order Status Workflow', () => {
  let orderId;

  test('creates a new order with default status pending', async () => {
    const res = await request(app)
      .post('/api/orders')
      .send({ user_id: userId, product: 'Monitor', quantity: 1 });
    expect(res.status).toBe(201);
    expect(res.body.status).toBe('pending');
    orderId = res.body.id;
  });

  test('updates order status from pending to processing', async () => {
    const res = await request(app)
      .put(`/api/orders/${orderId}`)
      .send({ status: 'processing' });
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('processing');
  });

  test('updates order status to shipped', async () => {
    const res = await request(app)
      .put(`/api/orders/${orderId}`)
      .send({ status: 'shipped' });
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('shipped');
  });

  test('rejects invalid status value', async () => {
    const res = await request(app)
      .put(`/api/orders/${orderId}`)
      .send({ status: 'lost' });
    expect(res.status).toBe(400);
  });
});

describe('ERP Integration — Cascade Delete', () => {
  test('deleting a user cascades and removes their orders', async () => {
    // Create a fresh user + order
    const userRes = await request(app)
      .post('/api/users')
      .send({ name: 'Temp User', email: 'temp@erp.com' });
    const tempId = userRes.body.id;

    await request(app)
      .post('/api/orders')
      .send({ user_id: tempId, product: 'Temp Item', quantity: 1 });

    // Confirm order exists
    const before = await request(app).get(`/api/orders/user/${tempId}`);
    expect(before.body.length).toBeGreaterThan(0);

    // Delete user
    await request(app).delete(`/api/users/${tempId}`);

    // Orders should be gone (CASCADE)
    const after = await request(app).get(`/api/orders/user/${tempId}`);
    expect(after.body.length).toBe(0);
  });
});
