var express = require('express')
var app = express()

var unusedConfig = { debug: true }

const cors = require('cors')
app.use(cors())

app.use(express.json())

const users = require('./users-before')
app.use('/api/users', users)

app.get('/health', (req, res) => {
  if (process.env.NODE_ENV == 'production') {
    res.json({ status: 'production' })
  } else {
    res.json({ status: 'OK' })
  }
})

app.listen(3001, function () {
  console.log('Server started on 3001')
})

module.exports = app
