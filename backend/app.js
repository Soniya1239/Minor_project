const express = require('express')
const helmet = require('helmet')
const cors = require('cors')
const rateLimit = require('express-rate-limit')
const app = express()
app.set('trust proxy', 1)
app.use(helmet())
const origins = (process.env.CORS_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((s) => s.trim())
app.use(
  cors({
    origin: (origin, callback) =>
      callback(null, !origin || origins.includes(origin)),
  }),
)
app.use(express.json({ limit: '1mb' }))
app.get('/api/health', (req, res) => res.json({ status: 'ok' }))
app.use(
  '/api',
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 300,
    standardHeaders: true,
    legacyHeaders: false,
  }),
)
app.use(
  '/api/auth',
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    standardHeaders: true,
    legacyHeaders: false,
  }),
)
app.use('/api', require('./routes'))
app.use((req, res) => res.status(404).json({ message: 'Not found' }))
app.use((err, req, res, _next) => {
  if (err.code === 11000)
    return res.status(409).json({ message: 'This record already exists' })
  if (
    err.name === 'ValidationError' ||
    err.name === 'CastError' ||
    err.type === 'entity.parse.failed'
  )
    return res.status(400).json({
      message:
        err.name === 'ValidationError'
          ? Object.values(err.errors)
              .map((e) => e.message)
              .join(', ')
          : 'Invalid request',
    })
  console.error(err.status ? err.message : err)
  res
    .status(err.status || 500)
    .json({ message: err.status ? err.message : 'Internal server error' })
})
module.exports = app
