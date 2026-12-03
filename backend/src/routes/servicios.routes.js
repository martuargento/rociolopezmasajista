const express = require('express')
const asyncHandler = require('../middleware/asyncHandler')
const { listarServicios } = require('../controllers/servicios.controller')

const router = express.Router()

router.get('/services', asyncHandler(listarServicios))

module.exports = router
