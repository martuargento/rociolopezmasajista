const express = require('express')
const asyncHandler = require('../middleware/asyncHandler')
const auth = require('../middleware/auth')
const prisma = require('../lib/prisma')
const content = require('../controllers/content.controller')
const publicController = require('../controllers/public.controller')
const { toApiAdministrator, toApiService } = require('../lib/apiSerializers')
const { upload } = require('../middleware/upload')

const router = express.Router()

router.use(auth)

router.get('/me', asyncHandler(async (req, res) => {
  const admin = await prisma.administrador.findUnique({
    where: { id: req.adminId },
    select: { id: true, usuario: true },
  })
  if (!admin) {
    res.status(401).json({ error: 'La cuenta administrativa ya no está disponible.' })
    return
  }
  res.json(toApiAdministrator(admin))
}))

router.get('/summary', asyncHandler(async (req, res) => {
  const [reviews, hiddenReviews, galleryItems, testimonials] = await Promise.all([
    prisma.opinion.count(),
    prisma.opinion.count({ where: { oculta: true } }),
    prisma.imagen.count({ where: { tipo: 'gallery' } }),
    prisma.imagen.count({ where: { tipo: 'testimonial' } }),
  ])
  res.json({ reviews, hiddenReviews, galleryItems, testimonials })
}))

router.get('/services', asyncHandler(async (req, res) => {
  const services = await prisma.servicio.findMany({ orderBy: { orden: 'asc' } })
  res.json(services.map(toApiService))
}))
router.patch('/services/:id', asyncHandler(publicController.updateService))

router.get('/reviews', asyncHandler(publicController.listAdminReviews))
router.patch('/reviews/:id', asyncHandler(publicController.setReviewVisibility))
router.delete('/reviews/:id', asyncHandler(publicController.deleteReview))
router.get('/review-reports', asyncHandler(publicController.listReviewReports))
router.patch('/review-reports/:id', asyncHandler(publicController.resolveReviewReport))

router.get('/content', asyncHandler(content.listAdmin))
router.post('/content', upload.single('image'), asyncHandler(content.create))
router.patch('/content/order', asyncHandler(content.reorder))
router.patch('/content/:id', asyncHandler(content.update))
router.delete('/content/:id', asyncHandler(content.remove))

router.get('/analytics', asyncHandler(publicController.getMetrics))

module.exports = router
