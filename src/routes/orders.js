// Orders routes — ERP module linked to users (foreign key: user_id)
const express = require('express');
const { body, param, validationResult } = require('express-validator');
const { getDb } = require('../db');

const router = express.Router();

const orderValidation = [
  body('user_id').isInt({ min: 1 }).withMessage('user_id must be a positive integer'),
  body('product').trim().notEmpty().withMessage('Product is required').isLength({ max: 200 }),
  body('quantity').isInt({ min: 1 }).withMessage('Quantity must be at least 1'),
  body('status').optional().isIn(['pending', 'processing', 'shipped', 'delivered', 'cancelled'])
    .withMessage('Invalid status value')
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

// GET /api/orders — list all orders with user info (JOIN)
router.get('/', (req, res) => {
  try {
    const orders = getDb().prepare(`
      SELECT orders.*, users.name AS user_name, users.email AS user_email
      FROM orders
      JOIN users ON orders.user_id = users.id
      ORDER BY orders.created_at DESC
    `).all();
    res.json(orders);
  } catch {
    res.status(500).json({ error: 'Database error' });
  }
});

// GET /api/orders/user/:userId — get all orders for a specific user
router.get('/user/:userId', param('userId').isInt({ min: 1 }), (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
  const orders = getDb().prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC').all(req.params.userId);
  res.json(orders);
});

// GET /api/orders/:id — get one order
router.get('/:id', idValidation, (req, res) => {
  if (!validate(req, res)) return;
  const order = getDb().prepare('SELECT * FROM orders WHERE id = ?').get(req.params.id);
  if (!order) return res.status(404).json({ error: 'Order not found' });
  res.json(order);
});

// POST /api/orders — create order (must link to existing user)
router.post('/', orderValidation, (req, res) => {
  if (!validate(req, res)) return;
  const { user_id, product, quantity, status } = req.body;

  // Verify user exists before creating order
  const user = getDb().prepare('SELECT id FROM users WHERE id = ?').get(user_id);
  if (!user) return res.status(404).json({ error: 'User not found — cannot create order' });

  try {
    const result = getDb()
      .prepare('INSERT INTO orders (user_id, product, quantity, status) VALUES (?, ?, ?, ?)')
      .run(user_id, product, quantity || 1, status || 'pending');
    res.status(201).json({ id: result.lastInsertRowid, user_id, product, quantity: quantity || 1, status: status || 'pending' });
  } catch {
    res.status(500).json({ error: 'Database error' });
  }
});

// PUT /api/orders/:id — update order status
router.put('/:id', [idValidation, body('status').isIn(['pending', 'processing', 'shipped', 'delivered', 'cancelled'])], (req, res) => {
  if (!validate(req, res)) return;
  const result = getDb().prepare('UPDATE orders SET status = ? WHERE id = ?').run(req.body.status, req.params.id);
  if (result.changes === 0) return res.status(404).json({ error: 'Order not found' });
  res.json({ id: parseInt(req.params.id), status: req.body.status });
});

// DELETE /api/orders/:id — delete order
router.delete('/:id', idValidation, (req, res) => {
  if (!validate(req, res)) return;
  const result = getDb().prepare('DELETE FROM orders WHERE id = ?').run(req.params.id);
  if (result.changes === 0) return res.status(404).json({ error: 'Order not found' });
  res.json({ message: 'Order deleted successfully' });
});

module.exports = router;
