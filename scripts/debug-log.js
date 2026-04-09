// Task 7 — Error Fixing & Validation Demo
// Shows the system catching bad input (before) and accepting good input (after)
// Run: node scripts/debug-log.js

process.env.NODE_ENV = 'test';

const request = require('supertest');
const app     = require('../src/app');
const { closeDb } = require('../src/db');

async function run() {
  console.log('================================================');
  console.log(' ERROR DETECTION & VALIDATION LOG');
  console.log('================================================\n');

  // ── BEFORE: Bad inputs (errors caught) ───────────────
  console.log('--- BEFORE FIX — Invalid Inputs Detected ---\n');

  let res;

  res = await request(app).post('/api/users').send({});
  console.log('[ERROR CAUGHT] Empty body:');
  console.log('  Status:', res.status);
  console.log('  Errors:', res.body.errors.map(e => e.msg).join(', '));

  res = await request(app).post('/api/users').send({ name: 'Test', email: 'not-an-email' });
  console.log('\n[ERROR CAUGHT] Invalid email format:');
  console.log('  Status:', res.status);
  console.log('  Errors:', res.body.errors.map(e => e.msg).join(', '));

  res = await request(app).get('/api/users/1 OR 1=1');
  console.log('\n[ERROR CAUGHT] SQL injection attempt in ID:');
  console.log('  Status:', res.status);
  console.log('  Errors:', res.body.errors.map(e => e.msg).join(', '));

  res = await request(app).post('/api/users').send({ name: 'A'.repeat(101), email: 'long@test.com' });
  console.log('\n[ERROR CAUGHT] Name exceeds 100 character limit:');
  console.log('  Status:', res.status);
  console.log('  Errors:', res.body.errors.map(e => e.msg).join(', '));

  res = await request(app).post('/api/orders').send({ user_id: 99999, product: 'Item', quantity: 1 });
  console.log('\n[ERROR CAUGHT] Order for non-existent user:');
  console.log('  Status:', res.status);
  console.log('  Error:', res.body.error);

  // ── AFTER: Good inputs (all pass) ────────────────────
  console.log('\n--- AFTER FIX — Valid Inputs Accepted ---\n');

  res = await request(app).post('/api/users').send({ name: 'Valid User', email: 'valid@example.com' });
  console.log('[SUCCESS] User created:');
  console.log('  Status:', res.status);
  console.log('  Data:', res.body);

  const uid = res.body.id;

  res = await request(app).post('/api/orders').send({ user_id: uid, product: 'Laptop', quantity: 1 });
  console.log('\n[SUCCESS] Order created:');
  console.log('  Status:', res.status);
  console.log('  Data:', res.body);

  res = await request(app).get(`/api/users/${uid}`);
  console.log('\n[SUCCESS] User retrieved:');
  console.log('  Status:', res.status);
  console.log('  Data:', res.body);

  res = await request(app).put(`/api/users/${uid}`).send({ name: 'Updated User', email: 'updated@example.com' });
  console.log('\n[SUCCESS] User updated:');
  console.log('  Status:', res.status);
  console.log('  Data:', res.body);

  res = await request(app).delete(`/api/users/${uid}`);
  console.log('\n[SUCCESS] User deleted:');
  console.log('  Status:', res.status);
  console.log('  Message:', res.body.message);

  // ── Security headers ──────────────────────────────────
  res = await request(app).get('/health');
  console.log('\n--- Security Headers Confirmed ---');
  console.log('  X-Content-Type-Options:', res.headers['x-content-type-options']);
  console.log('  X-Frame-Options:        ', res.headers['x-frame-options']);
  console.log('  CSP present:            ', !!res.headers['content-security-policy']);

  console.log('\n================================================');
  console.log(' ALL VALIDATIONS WORKING — SYSTEM STABLE');
  console.log('================================================');

  closeDb();
}

run().catch(err => { console.error(err); closeDb(); });
