const cors = require('cors')
const express = require('express')
const helmet = require('helmet')
const path = require('node:path')
const rutasAutenticacion = require('../routes/auth.routes')
const rutasAnaliticas = require('../routes/analiticas.routes')
const rutasAdministracion = require('../routes/admin.routes')
const rutasContenido = require('../routes/contenido.routes')
const rutasOpiniones = require('../routes/opiniones.routes')
const rutasServicios = require('../routes/servicios.routes')

const app = express()
const origenesPermitidos = (process.env.CORS_ORIGINS || 'http://localhost:5173,http://127.0.0.1:5173')
  .split(',')
  .map((origen) => origen.trim())
  .filter(Boolean)

app.disable('x-powered-by')
if (process.env.NODE_ENV === 'production' || process.env.VERCEL) {
  app.set('trust proxy', 1)
}
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
}))
app.use(cors({
  origin(origen, callback) {
    if (!origen || origenesPermitidos.includes(origen)) {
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

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'rocio-masajes-api' })
})
app.use('/api/auth', rutasAutenticacion)
app.use('/api/admin', rutasAdministracion)
app.use('/api', rutasServicios)
app.use('/api', rutasOpiniones)
app.use('/api', rutasContenido)
app.use('/api', rutasAnaliticas)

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
