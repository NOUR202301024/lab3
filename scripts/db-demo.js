// Task 5 — Database Demo: connection + full CRUD with printed output
// Run: node scripts/db-demo.js

process.env.NODE_ENV = 'test';

const { getDb, closeDb } = require('../src/db');

const db = getDb();

console.log('================================================');
console.log(' DATABASE CONNECTION & CRUD OPERATIONS DEMO');
console.log('================================================\n');

console.log('[CONNECTION] SQLite database connected successfully');
console.log('[SCHEMA]    Tables: users, orders\n');

// ── CREATE ────────────────────────────────────────────
console.log('--- CREATE (INSERT) ---');
const u1 = db.prepare('INSERT INTO users (name, email) VALUES (?, ?)').run('Alice Johnson', 'alice@demo.com');
const u2 = db.prepare('INSERT INTO users (name, email) VALUES (?, ?)').run('Bob Smith', 'bob@demo.com');
console.log('Inserted user:', { id: u1.lastInsertRowid, name: 'Alice Johnson', email: 'alice@demo.com' });
console.log('Inserted user:', { id: u2.lastInsertRowid, name: 'Bob Smith', email: 'bob@demo.com' });

const o1 = db.prepare('INSERT INTO orders (user_id, product, quantity, status) VALUES (?, ?, ?, ?)').run(u1.lastInsertRowid, 'Laptop', 1, 'pending');
const o2 = db.prepare('INSERT INTO orders (user_id, product, quantity, status) VALUES (?, ?, ?, ?)').run(u1.lastInsertRowid, 'Mouse', 2, 'shipped');
console.log('Inserted order:', { id: o1.lastInsertRowid, user_id: u1.lastInsertRowid, product: 'Laptop', status: 'pending' });
console.log('Inserted order:', { id: o2.lastInsertRowid, user_id: u1.lastInsertRowid, product: 'Mouse', status: 'shipped' });

// ── READ ──────────────────────────────────────────────
console.log('\n--- READ (SELECT) ---');
const allUsers = db.prepare('SELECT * FROM users').all();
console.log('All users:');
console.table(allUsers);

const userOrders = db.prepare(`
  SELECT orders.*, users.name AS user_name
  FROM orders JOIN users ON orders.user_id = users.id
`).all();
console.log('All orders with user info (JOIN):');
console.table(userOrders);

// ── UPDATE ────────────────────────────────────────────
console.log('--- UPDATE ---');
db.prepare('UPDATE users SET name = ? WHERE id = ?').run('Alice Updated', u1.lastInsertRowid);
db.prepare('UPDATE orders SET status = ? WHERE id = ?').run('delivered', o1.lastInsertRowid);
const updatedUser = db.prepare('SELECT * FROM users WHERE id = ?').get(u1.lastInsertRowid);
const updatedOrder = db.prepare('SELECT * FROM orders WHERE id = ?').get(o1.lastInsertRowid);
console.log('Updated user:', updatedUser);
console.log('Updated order status:', updatedOrder);

// ── DELETE ────────────────────────────────────────────
console.log('\n--- DELETE ---');
db.prepare('DELETE FROM users WHERE id = ?').run(u2.lastInsertRowid);
const remaining = db.prepare('SELECT * FROM users').all();
console.log('Remaining users after delete:', remaining.length);

// ── CONSTRAINTS ───────────────────────────────────────
console.log('\n--- CONSTRAINT TESTS ---');
try {
  db.prepare('INSERT INTO users (name, email) VALUES (?, ?)').run('Duplicate', 'alice@demo.com');
} catch (err) {
  console.log('UNIQUE constraint enforced:', err.message);
}

try {
  db.prepare('INSERT INTO users (name, email) VALUES (?, ?)').run(null, 'noname@demo.com');
} catch (err) {
  console.log('NOT NULL constraint enforced:', err.message);
}

try {
  db.prepare('INSERT INTO orders (user_id, product, quantity, status) VALUES (?, ?, ?, ?)').run(99999, 'Ghost', 1, 'pending');
} catch (err) {
  console.log('FOREIGN KEY constraint enforced:', err.message);
}

console.log('\n================================================');
console.log(' ALL DATABASE OPERATIONS COMPLETED SUCCESSFULLY');
console.log('================================================');

closeDb();
