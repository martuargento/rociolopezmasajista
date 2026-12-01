const cors = require('cors')
const express = require('express')
const helmet = require('helmet')
const path = require('node:path')
const authRoutes = require('../routes/auth.routes')
const publicRoutes = require('../routes/public.routes')
const adminRoutes = require('../routes/admin.routes')

const app = express()
const allowedOrigins = (process.env.CORS_ORIGINS || 'http://localhost:5173,http://127.0.0.1:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean)

app.disable('x-powered-by')
if (process.env.NODE_ENV === 'production' || process.env.VERCEL) {
  app.set('trust proxy', 1)
}
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
}))
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true)
      return
    }
    const error = new Error('Origen no permitido por CORS.')
    error.statusCode = 403
    callback(error)
  },
}))
app.use(express.json({ limit: '100kb' }))
if (!process.env.VERCEL && process.env.NODE_ENV !== 'production') {
  app.use('/media', express.static(path.resolve(__dirname, '../../media'), {
    dotfiles: 'deny',
    index: false,
    maxAge: '1d',
  }))
}

app.use('/api/auth', authRoutes)
app.use('/api/admin', adminRoutes)
app.use('/api', publicRoutes)

app.use((req, res) => {
  res.status(404).json({ error: 'Ruta no encontrada.' })
})

app.use((error, req, res, next) => {
  console.error('Error en solicitud API:', error)
  if (res.headersSent) {
    next(error)
    return
  }
  const status = error.statusCode
    || (error.code === 'LIMIT_FILE_SIZE' ? 413 : 500)
  const message = status === 500
    ? 'Error interno del servidor.'
    : error.message
  res.status(status).json({ error: message })
})

module.exports = app
