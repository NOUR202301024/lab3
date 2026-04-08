// ✅ AFTER FIX — Safe CRUD routes with validation and parameterized queries
const express = require('express');
const { body, param, validationResult } = require('express-validator');
const { getDb } = require('../db');

const router = express.Router();

// Validation rules
const userValidation = [
  body('name').trim().notEmpty().withMessage('Name is required').isLength({ max: 100 }),
  body('email').isEmail().withMessage('Valid email required').normalizeEmail()
];

const idValidation = param('id').isInt({ min: 1 }).withMessage('ID must be a positive integer');

function validate(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(400).json({ errors: errors.array() });
    return false;
  }
  return true;
}

// GET /api/users — list all users
router.get('/', (req, res) => {
  try {
    // ✅ Parameterized query (no SQL injection risk)
    const users = getDb().prepare('SELECT * FROM users ORDER BY created_at DESC').all();
    res.json(users);
  } catch {
    res.status(500).json({ error: 'Database error' });
  }
});

// GET /api/users/:id — get one user
router.get('/:id', idValidation, (req, res) => {
  if (!validate(req, res)) return;
  // ✅ Parameterized query
  const user = getDb().prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json(user);
});

// POST /api/users — create user
router.post('/', userValidation, (req, res) => {
  if (!validate(req, res)) return;
  const { name, email } = req.body;
  try {
    const result = getDb().prepare('INSERT INTO users (name, email) VALUES (?, ?)').run(name, email);
    res.status(201).json({ id: result.lastInsertRowid, name, email });
  } catch (err) {
    if (err.message.includes('UNIQUE')) return res.status(409).json({ error: 'Email already exists' });
    res.status(500).json({ error: 'Database error' });
  }
});

// PUT /api/users/:id — update user
router.put('/:id', [idValidation, ...userValidation], (req, res) => {
  if (!validate(req, res)) return;
  const { name, email } = req.body;
  try {
    const result = getDb().prepare('UPDATE users SET name = ?, email = ? WHERE id = ?').run(name, email, req.params.id);
    if (result.changes === 0) return res.status(404).json({ error: 'User not found' });
    res.json({ id: parseInt(req.params.id), name, email });
  } catch (err) {
    if (err.message.includes('UNIQUE')) return res.status(409).json({ error: 'Email already exists' });
    res.status(500).json({ error: 'Database error' });
  }
});

// DELETE /api/users/:id — delete user
router.delete('/:id', idValidation, (req, res) => {
  if (!validate(req, res)) return;
  const result = getDb().prepare('DELETE FROM users WHERE id = ?').run(req.params.id);
  if (result.changes === 0) return res.status(404).json({ error: 'User not found' });
  res.json({ message: 'User deleted successfully' });
});

module.exports = router;
