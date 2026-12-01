const express = require('express')
const asyncHandler = require('../middleware/asyncHandler')
const auth = require('../middleware/auth')
const prisma = require('../lib/prisma')
const content = require('../controllers/content.controller')
const publicController = require('../controllers/public.controller')
const { upload } = require('../middleware/upload')

const router = express.Router()

router.use(auth)

router.get('/me', asyncHandler(async (req, res) => {
  const admin = await prisma.adminUser.findUnique({
    where: { id: req.adminId },
    select: { id: true, username: true },
  })
  if (!admin) {
    res.status(401).json({ error: 'La cuenta administrativa ya no está disponible.' })
    return
  }
  res.json(admin)
}))

router.get('/summary', asyncHandler(async (req, res) => {
  const [reviews, hiddenReviews, galleryItems, testimonials] = await Promise.all([
    prisma.review.count(),
    prisma.review.count({ where: { hidden: true } }),
    prisma.contentItem.count({ where: { type: 'gallery' } }),
    prisma.contentItem.count({ where: { type: 'testimonial' } }),
  ])
  res.json({ reviews, hiddenReviews, galleryItems, testimonials })
}))

router.get('/services', asyncHandler(async (req, res) => {
  const services = await prisma.service.findMany({ orderBy: { sortOrder: 'asc' } })
  res.json(services)
}))
router.patch('/services/:id', asyncHandler(publicController.updateService))

router.get('/reviews', asyncHandler(publicController.listAdminReviews))
router.patch('/reviews/:id', asyncHandler(publicController.setReviewVisibility))
router.delete('/reviews/:id', asyncHandler(publicController.deleteReview))

router.get('/content', asyncHandler(content.listAdmin))
router.post('/content', upload.single('image'), asyncHandler(content.create))
router.patch('/content/order', asyncHandler(content.reorder))
router.patch('/content/:id', asyncHandler(content.update))
router.delete('/content/:id', asyncHandler(content.remove))

router.get('/analytics', asyncHandler(publicController.getMetrics))

module.exports = router
