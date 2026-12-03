const express = require('express')
const rateLimit = require('express-rate-limit')
const asyncHandler = require('../middleware/asyncHandler')
const opiniones = require('../controllers/opiniones.controller')

const router = express.Router()
const limitePublicacionOpiniones = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Se alcanzó el límite de reseñas por el momento.' },
})
const limiteDenuncias = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Se alcanzó el límite de denuncias por el momento.' },
})
const limiteBloqueos = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Se alcanzó el límite de bloqueos por el momento.' },
})

router.delete('/cuenta', asyncHandler(opiniones.eliminarCuenta))
router.get('/opiniones', asyncHandler(opiniones.listarOpiniones))
router.post('/opiniones', limitePublicacionOpiniones, asyncHandler(opiniones.crearOpinion))
router.post('/opiniones/:id/denunciar', limiteDenuncias, asyncHandler(opiniones.crearDenunciaOpinion))
router.post('/opiniones/:id/bloquear-autor', limiteBloqueos, asyncHandler(opiniones.bloquearAutorOpinion))

module.exports = router
