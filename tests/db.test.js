// 🧪 Database Tests — Direct SQLite CRUD operations
const { getDb, closeDb } = require('../src/db');

let db;

beforeAll(() => {
  process.env.NODE_ENV = 'test';
  db = getDb();
});

afterAll(() => { closeDb(); });

describe('🗄️ Database — Table Structure', () => {
  test('users table exists', () => {
    const table = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='users'").get();
    expect(table).toBeTruthy();
    expect(table.name).toBe('users');
  });

  test('users table has required columns', () => {
    const cols = db.prepare("PRAGMA table_info(users)").all().map(c => c.name);
    expect(cols).toContain('id');
    expect(cols).toContain('name');
    expect(cols).toContain('email');
    expect(cols).toContain('created_at');
  });
});

describe('🗄️ Database — CREATE (INSERT)', () => {
  test('inserts a user and returns an ID', () => {
    const result = db.prepare('INSERT INTO users (name, email) VALUES (?, ?)').run('Test User', 'db_insert@test.com');
    expect(result.lastInsertRowid).toBeGreaterThan(0);
    expect(result.changes).toBe(1);
  });

  test('enforces UNIQUE constraint on email', () => {
    db.prepare('INSERT INTO users (name, email) VALUES (?, ?)').run('Unique A', 'unique@test.com');
    expect(() => {
      db.prepare('INSERT INTO users (name, email) VALUES (?, ?)').run('Unique B', 'unique@test.com');
    }).toThrow();
  });

  test('enforces NOT NULL on name', () => {
    expect(() => {
      db.prepare('INSERT INTO users (name, email) VALUES (?, ?)').run(null, 'noname@test.com');
    }).toThrow();
  });
});

describe('🗄️ Database — READ (SELECT)', () => {
  test('retrieves a user by email', () => {
    db.prepare('INSERT INTO users (name, email) VALUES (?, ?)').run('Read Test', 'db_read@test.com');
    const user = db.prepare('SELECT * FROM users WHERE email = ?').get('db_read@test.com');
    expect(user).toBeTruthy();
    expect(user.name).toBe('Read Test');
  });

  test('returns undefined for non-existent record', () => {
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(999999);
    expect(user).toBeUndefined();
  });

  test('SELECT all returns an array', () => {
    const users = db.prepare('SELECT * FROM users').all();
    expect(Array.isArray(users)).toBe(true);
  });
});

describe('🗄️ Database — UPDATE', () => {
  test('updates a user name', () => {
    const r = db.prepare('INSERT INTO users (name, email) VALUES (?, ?)').run('Before Update', 'db_update@test.com');
    db.prepare('UPDATE users SET name = ? WHERE id = ?').run('After Update', r.lastInsertRowid);
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(r.lastInsertRowid);
    expect(user.name).toBe('After Update');
  });

  test('returns 0 changes when ID does not exist', () => {
    const result = db.prepare('UPDATE users SET name = ? WHERE id = ?').run('Ghost', 999999);
    expect(result.changes).toBe(0);
  });
});

describe('🗄️ Database — DELETE', () => {
  test('deletes a user by ID', () => {
    const r = db.prepare('INSERT INTO users (name, email) VALUES (?, ?)').run('To Delete', 'db_delete@test.com');
    db.prepare('DELETE FROM users WHERE id = ?').run(r.lastInsertRowid);
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(r.lastInsertRowid);
    expect(user).toBeUndefined();
  });

  test('returns 0 changes when deleting non-existent ID', () => {
    const result = db.prepare('DELETE FROM users WHERE id = ?').run(999999);
    expect(result.changes).toBe(0);
  });
});
