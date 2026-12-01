const prisma = require('../lib/prisma')
const { toApiReview, toApiService } = require('../lib/apiSerializers')
const { getReviewIdentity } = require('../lib/supabaseAuth')

const validEvents = new Set(['page_view', 'booking_click', 'review_submitted'])

async function listServices(req, res) {
  const services = await prisma.servicio.findMany({
    where: { activo: true },
    orderBy: [{ orden: 'asc' }, { duracionMinutos: 'desc' }],
  })
  res.json(services.map(toApiService))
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
  const existing = await prisma.servicio.findUnique({ where: { id } })
  if (!existing) {
    res.status(404).json({ error: 'No se encontró el servicio.' })
    return
  }
  const servicio = await prisma.servicio.update({ where: { id }, data: { precioArs: priceArs } })
  res.json(toApiService(servicio))
}

async function listReviews(req, res) {
  const opiniones = await prisma.opinion.findMany({
    where: { oculta: false },
    orderBy: { creadoEn: 'desc' },
    take: 100,
  })
  res.json(opiniones.map(toApiReview))
}

async function listAdminReviews(req, res) {
  const opiniones = await prisma.opinion.findMany({ orderBy: { creadoEn: 'desc' }, take: 300 })
  res.json(opiniones.map(toApiReview))
}

async function createReview(req, res) {
  const identity = await getReviewIdentity(req.get('authorization'))
  const guestName = typeof req.body?.displayName === 'string' ? req.body.displayName.trim() : ''
  const comment = typeof req.body?.comment === 'string' ? req.body.comment.trim() : ''
  const rating = req.body?.rating
  const displayName = identity ? identity.displayName : guestName

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    res.status(400).json({ error: 'Elegí una calificación de 1 a 5 estrellas.' })
    return
  }
  if ((!identity && displayName.length > 80) || comment.length < 4 || comment.length > 1200) {
    res.status(400).json({ error: 'Ingresá un comentario de 4 a 1200 caracteres.' })
    return
  }

  const opinion = await prisma.opinion.create({
    data: {
      nombreVisible: displayName,
      calificacion: rating,
      comentario: comment,
      avatarUrl: identity?.avatarUrl,
      proveedorAutenticacion: identity?.provider,
      cuentaAutenticada: Boolean(identity),
    },
  })
  res.status(201).json(toApiReview(opinion))
}

async function setReviewVisibility(req, res) {
  const id = Number(req.params.id)
  const hidden = req.body?.hidden
  if (!Number.isInteger(id) || id < 1 || typeof hidden !== 'boolean') {
    res.status(400).json({ error: 'La solicitud de moderación no es válida.' })
    return
  }
  const existing = await prisma.opinion.findUnique({ where: { id } })
  if (!existing) {
    res.status(404).json({ error: 'No se encontró la opinión.' })
    return
  }
  const opinion = await prisma.opinion.update({ where: { id }, data: { oculta: hidden } })
  res.json(toApiReview(opinion))
}

async function deleteReview(req, res) {
  const id = Number(req.params.id)
  if (!Number.isInteger(id) || id < 1) {
    res.status(400).json({ error: 'La reseña solicitada no es válida.' })
    return
  }
  const existing = await prisma.opinion.findUnique({ where: { id } })
  if (!existing) {
    res.status(404).json({ error: 'No se encontró la opinión.' })
    return
  }
  await prisma.opinion.delete({ where: { id } })
  res.status(204).end()
}

async function trackEvent(req, res) {
  const name = req.body?.name
  if (!validEvents.has(name)) {
    res.status(400).json({ error: 'El evento solicitado no está permitido.' })
    return
  }
  const dayKey = new Date().toISOString().slice(0, 10)
  await prisma.analitica.create({ data: { nombre: name, fecha: dayKey } })
  res.status(202).json({ accepted: true })
}

async function getMetrics(req, res) {
  const since = new Date()
  since.setUTCDate(since.getUTCDate() - 29)
  const eventos = await prisma.analitica.groupBy({
    by: ['fecha', 'nombre'],
    where: { creadoEn: { gte: since } },
    _count: { _all: true },
    orderBy: { fecha: 'asc' },
  })
  const cantidadOpiniones = await prisma.opinion.count()
  const cantidadContenidoVisible = await prisma.imagen.count({ where: { visible: true } })
  res.json({
    since: since.toISOString().slice(0, 10),
    events: eventos.map(({ fecha, nombre, _count }) => ({ day: fecha, name: nombre, count: _count._all })),
    reviewsCount: cantidadOpiniones,
    visibleContentCount: cantidadContenidoVisible,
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
