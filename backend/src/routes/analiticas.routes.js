const express = require('express')
const rateLimit = require('express-rate-limit')
const asyncHandler = require('../middleware/asyncHandler')
const { registrarEvento } = require('../controllers/analiticas.controller')

const router = express.Router()
const limiteEventos = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 120,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Demasiados eventos. Intentá más tarde.' },
})

router.post('/analytics', limiteEventos, asyncHandler(registrarEvento))

module.exports = router
