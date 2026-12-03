const express = require('express')
const asyncHandler = require('../middleware/asyncHandler')
const contenido = require('../controllers/contenido.controller')

const router = express.Router()

router.get('/contenido/destacado', asyncHandler(contenido.listarContenidoDestacado))
router.get('/contenido', asyncHandler(contenido.listarContenidoPublico))

module.exports = router
