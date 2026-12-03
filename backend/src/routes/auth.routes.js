const express = require('express')
const rateLimit = require('express-rate-limit')
const asyncHandler = require('../middleware/asyncHandler')
const { iniciarSesion } = require('../controllers/auth.controller')

const router = express.Router()
const limiteInicioSesion = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: process.env.NODE_ENV === 'production' ? 10 : 100,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Demasiados intentos. Esperá unos minutos y volvé a probar.' },
})

router.post('/login', limiteInicioSesion, asyncHandler(iniciarSesion))

module.exports = router
