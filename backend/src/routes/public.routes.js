const express = require('express')
const rateLimit = require('express-rate-limit')
const asyncHandler = require('../middleware/asyncHandler')
const content = require('../controllers/content.controller')
const publicController = require('../controllers/public.controller')

const router = express.Router()
const reviewLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Se alcanzó el límite de reseñas por el momento.' },
})
const analyticsLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 120,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Demasiados eventos. Intentá más tarde.' },
})
const reportLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Se alcanzó el límite de denuncias por el momento.' },
})
const blockLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Se alcanzó el límite de bloqueos por el momento.' },
})

router.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'rocio-masajes-api' })
})
router.get('/services', asyncHandler(publicController.listServices))
router.delete('/account', asyncHandler(publicController.deleteAccount))
router.get('/reviews', asyncHandler(publicController.listReviews))
router.post('/reviews', reviewLimiter, asyncHandler(publicController.createReview))
router.post('/reviews/:id/report', reportLimiter, asyncHandler(publicController.createReviewReport))
router.post('/reviews/:id/block', blockLimiter, asyncHandler(publicController.blockReviewAuthor))
router.get('/content/featured', asyncHandler(content.listFeatured))
router.get('/content', asyncHandler(content.listPublic))
router.post('/analytics', analyticsLimiter, asyncHandler(publicController.trackEvent))

module.exports = router
