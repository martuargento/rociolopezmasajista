const express = require('express')
const asyncHandler = require('../middleware/asyncHandler')
const requerirAdmin = require('../middleware/auth.middleware')
const prisma = require('../lib/prisma')
const contenido = require('../controllers/contenido.controller')
const opiniones = require('../controllers/opiniones.controller')
const servicios = require('../controllers/servicios.controller')
const analiticas = require('../controllers/analiticas.controller')
const { serializarAdministradorApi, serializarServicioApi } = require('../lib/serializadoresApi')
const { subidaImagenes } = require('../middleware/cargaImagenes.middleware')

const router = express.Router()

router.use(requerirAdmin)

router.get('/me', asyncHandler(async (req, res) => {
  const administrador = await prisma.administrador.findUnique({
    where: { id: req.idAdministrador },
    select: { id: true, usuario: true },
  })
  if (!administrador) {
    res.status(401).json({ error: 'La cuenta administrativa ya no está disponible.' })
    return
  }
  res.json(serializarAdministradorApi(administrador))
}))

router.get('/resumen', asyncHandler(async (req, res) => {
  const [opiniones, opinionesOcultas, imagenesGaleria, testimonios] = await Promise.all([
    prisma.opinion.count(),
    prisma.opinion.count({ where: { oculta: true } }),
    prisma.imagen.count({ where: { tipo: 'galeria' } }),
    prisma.imagen.count({ where: { tipo: 'testimonio' } }),
  ])
  res.json({
    reviews: opiniones,
    hiddenReviews: opinionesOcultas,
    galleryItems: imagenesGaleria,
    testimonials,
  })
}))

router.get('/services', asyncHandler(async (req, res) => {
  const servicios = await prisma.servicio.findMany({ orderBy: { orden: 'asc' } })
  res.json(servicios.map(serializarServicioApi))
}))
router.patch('/services/:id', asyncHandler(servicios.actualizarServicio))

router.get('/opiniones', asyncHandler(opiniones.listarOpinionesAdmin))
router.patch('/opiniones/:id', asyncHandler(opiniones.cambiarVisibilidadOpinion))
router.delete('/opiniones/:id', asyncHandler(opiniones.eliminarOpinion))
router.get('/denuncias-opiniones', asyncHandler(opiniones.listarDenunciasOpinion))
router.patch('/denuncias-opiniones/:id', asyncHandler(opiniones.resolverDenunciaOpinion))

router.get('/contenido', asyncHandler(contenido.listarContenidoAdmin))
router.post('/contenido', subidaImagenes.single('image'), asyncHandler(contenido.crearContenido))
router.patch('/contenido/orden', asyncHandler(contenido.reordenarContenido))
router.patch('/contenido/:id', asyncHandler(contenido.actualizarContenido))
router.delete('/contenido/:id', asyncHandler(contenido.eliminarContenido))

router.get('/analytics', asyncHandler(analiticas.obtenerMetricas))

module.exports = router
