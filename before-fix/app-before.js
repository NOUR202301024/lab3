// ❌ BEFORE FIX — Insecure Express Application
// Issues detected by ESLint and security analysis:
//   ❌ [no-var]         Using 'var' instead of 'const'
//   ❌ [no-var]         Using 'var' instead of 'const'
//   ❌ No helmet        No security headers (X-Frame-Options, X-Content-Type-Options, etc.)
//   ❌ CORS open        Allows ALL origins — any website can call this API
//   ❌ No rate limiting Anyone can flood the server with requests (DoS risk)
//   ❌ [no-unused-vars] Variable declared but never used

var express = require('express')   // ❌ ESLint: no-var
var app = express()                 // ❌ ESLint: no-var

var unusedConfig = { debug: true }  // ❌ ESLint: no-unused-vars

// ❌ No helmet — response will have NO security headers
// ❌ Open CORS — any origin allowed
const cors = require('cors')
app.use(cors())  // Allows * (all origins)

// ❌ No rate limiting
app.use(express.json())

const users = require('./users-before')
app.use('/api/users', users)

app.get('/health', (req, res) => {
  // ❌ eqeqeq: using == instead of ===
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
