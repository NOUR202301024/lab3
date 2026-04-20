var express = require('express')
var router = express.Router()
const Database = require('better-sqlite3')
var db = new Database(':memory:')

var unusedHelper = 'helper'

db.exec('CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, email TEXT)')

router.get('/:id', function (req, res) {
  var id = req.params.id

  var user = db.prepare('SELECT * FROM users WHERE id = ' + id).get()

  if (user == null) {
    res.status(404).json({ error: 'not found' })
  } else {
    res.json(user)
  }
})

router.post('/', function (req, res) {
  var name = req.body.name
  var email = req.body.email

  var result = db.prepare('INSERT INTO users (name, email) VALUES (?, ?)').run(name, email)
  res.json({ id: result.lastInsertRowid })
})

module.exports = router
