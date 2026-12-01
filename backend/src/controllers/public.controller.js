const prisma = require('../lib/prisma')

const validEvents = new Set(['page_view', 'booking_click', 'review_submitted'])

async function listServices(req, res) {
  const services = await prisma.service.findMany({
    where: { active: true },
    orderBy: { sortOrder: 'asc' },
  })
  res.json(services)
}

async function updateService(req, res) {
  const id = Number(req.params.id)
  const priceArs = req.body?.priceArs
  if (!Number.isInteger(id) || id < 1) {
    res.status(400).json({ error: 'El servicio solicitado no es válido.' })
    return
  }
  if (!Number.isInteger(priceArs) || priceArs < 0 || priceArs > 100000000) {
    res.status(400).json({ error: 'El precio debe ser un importe válido en pesos.' })
    return
  }
  const existing = await prisma.service.findUnique({ where: { id } })
  if (!existing) {
    res.status(404).json({ error: 'No se encontró el servicio.' })
    return
  }
  const service = await prisma.service.update({ where: { id }, data: { priceArs } })
  res.json(service)
}

async function listReviews(req, res) {
  const reviews = await prisma.review.findMany({
    where: { hidden: false },
    orderBy: { createdAt: 'desc' },
    take: 100,
  })
  res.json(reviews)
}

async function listAdminReviews(req, res) {
  const reviews = await prisma.review.findMany({ orderBy: { createdAt: 'desc' }, take: 300 })
  res.json(reviews)
}

async function createReview(req, res) {
  const displayName = typeof req.body?.displayName === 'string' ? req.body.displayName.trim() : ''
  const comment = typeof req.body?.comment === 'string' ? req.body.comment.trim() : ''
  const rating = req.body?.rating

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    res.status(400).json({ error: 'Elegí una calificación de 1 a 5 estrellas.' })
    return
  }
  if (displayName.length > 80 || comment.length < 4 || comment.length > 1200) {
    res.status(400).json({ error: 'Ingresá un comentario de 4 a 1200 caracteres.' })
    return
  }

  const review = await prisma.review.create({
    data: { displayName, rating, comment },
  })
  res.status(201).json(review)
}

async function setReviewVisibility(req, res) {
  const id = Number(req.params.id)
  const hidden = req.body?.hidden
  if (!Number.isInteger(id) || id < 1 || typeof hidden !== 'boolean') {
    res.status(400).json({ error: 'La solicitud de moderación no es válida.' })
    return
  }
  const existing = await prisma.review.findUnique({ where: { id } })
  if (!existing) {
    res.status(404).json({ error: 'No se encontró la opinión.' })
    return
  }
  const review = await prisma.review.update({ where: { id }, data: { hidden } })
  res.json(review)
}

async function deleteReview(req, res) {
  const id = Number(req.params.id)
  if (!Number.isInteger(id) || id < 1) {
    res.status(400).json({ error: 'La reseña solicitada no es válida.' })
    return
  }
  const existing = await prisma.review.findUnique({ where: { id } })
  if (!existing) {
    res.status(404).json({ error: 'No se encontró la opinión.' })
    return
  }
  await prisma.review.delete({ where: { id } })
  res.status(204).end()
}

async function trackEvent(req, res) {
  const name = req.body?.name
  if (!validEvents.has(name)) {
    res.status(400).json({ error: 'El evento solicitado no está permitido.' })
    return
  }
  const dayKey = new Date().toISOString().slice(0, 10)
  await prisma.analyticsEvent.create({ data: { name, dayKey } })
  res.status(202).json({ accepted: true })
}

async function getMetrics(req, res) {
  const since = new Date()
  since.setUTCDate(since.getUTCDate() - 29)
  const events = await prisma.analyticsEvent.groupBy({
    by: ['dayKey', 'name'],
    where: { createdAt: { gte: since } },
    _count: { _all: true },
    orderBy: { dayKey: 'asc' },
  })
  const reviewsCount = await prisma.review.count()
  const visibleContentCount = await prisma.contentItem.count({ where: { visible: true } })
  res.json({
    since: since.toISOString().slice(0, 10),
    events: events.map(({ dayKey, name, _count }) => ({ day: dayKey, name, count: _count._all })),
    reviewsCount,
    visibleContentCount,
    privacy: 'No se registran IP, identificadores de usuario ni datos personales de visitantes.',
  })
}

module.exports = {
  createReview,
  deleteReview,
  getMetrics,
  listAdminReviews,
  listReviews,
  listServices,
  setReviewVisibility,
  trackEvent,
  updateService,
}
