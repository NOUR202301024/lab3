// ❌ BEFORE FIX — Vulnerable CRUD Routes
// Issues:
//   ❌ [no-var]         Using 'var' throughout
//   ❌ SQL Injection     Direct string concatenation in queries
//   ❌ No validation    Accepts any input without checking
//   ❌ [no-unused-vars] Declared variable never used
//   ❌ [eqeqeq]         Using == instead of ===

var express = require('express')        // ❌ ESLint: no-var
var router = express.Router()           // ❌ ESLint: no-var
const Database = require('better-sqlite3')
var db = new Database(':memory:')       // ❌ ESLint: no-var

var unusedHelper = 'helper'             // ❌ ESLint: no-unused-vars

db.exec('CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, email TEXT)')

// GET /:id — SQL INJECTION VULNERABILITY
router.get('/:id', function (req, res) {
  var id = req.params.id  // ❌ ESLint: no-var

  // ❌ CRITICAL: Direct string concatenation — SQL Injection!
  // Attacker input like: "1 OR 1=1" returns ALL users
  // Attacker input like: "1; DROP TABLE users--" destroys the database
  var user = db.prepare('SELECT * FROM users WHERE id = ' + id).get()  // ❌ SQL Injection

  // ❌ eqeqeq: using == instead of ===
  if (user == null) {
    res.status(404).json({ error: 'not found' })
  } else {
    res.json(user)
  }
})

// POST / — No input validation
router.post('/', function (req, res) {
  var name = req.body.name   // ❌ no-var
  var email = req.body.email // ❌ no-var

  // ❌ No validation: name/email can be null, undefined, or malicious
  var result = db.prepare('INSERT INTO users (name, email) VALUES (?, ?)').run(name, email) // ❌ no-var
  res.json({ id: result.lastInsertRowid })
})

module.exports = router
