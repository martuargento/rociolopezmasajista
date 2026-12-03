const prisma = require('../lib/prisma')
const { toApiReview, toApiService } = require('../lib/apiSerializers')
const { sendReviewNotification } = require('../lib/reviewNotifications')
const { deleteSupabaseUser, getReviewIdentity } = require('../lib/supabaseAuth')

const validEvents = new Set(['page_view', 'booking_click', 'review_submitted'])
const validReportReasons = new Set(['harassment', 'privacy', 'spam', 'other'])
const reviewTermsVersion = '2026-12-03'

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
  const identity = await getReviewIdentity(req.get('authorization'))
  const where = { oculta: false }
  if (identity) {
    const blocks = await prisma.bloqueoOpinion.findMany({
      where: { bloqueadorUserId: identity.userId },
      select: { bloqueadoUserId: true, bloqueadaOpinionId: true },
    })
    const blockedUserIds = blocks.map((block) => block.bloqueadoUserId).filter(Boolean)
    const blockedOpinionIds = blocks.map((block) => block.bloqueadaOpinionId).filter(Boolean)
    const exclusions = []
    if (blockedUserIds.length) exclusions.push({ authUserId: { in: blockedUserIds } })
    if (blockedOpinionIds.length) exclusions.push({ id: { in: blockedOpinionIds } })
    if (exclusions.length) where.NOT = exclusions
  }
  const opiniones = await prisma.opinion.findMany({
    where,
    orderBy: { creadoEn: 'desc' },
    take: 100,
  })
  res.json(opiniones.map((opinion) => toApiReview(opinion, identity?.userId)))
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
  if (req.body?.termsVersion !== reviewTermsVersion) {
    res.status(400).json({ error: 'Aceptá los términos de opiniones vigentes para publicar.' })
    return
  }
  if ((!identity && displayName.length > 80) || (comment.length > 0 && comment.length < 4) || comment.length > 1200) {
    res.status(400).json({ error: 'El comentario debe tener entre 4 y 1200 caracteres, o quedar vacío.' })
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
      authUserId: identity?.userId,
      terminosVersion: reviewTermsVersion,
    },
  })
  let notificationSent = false
  try {
    await sendReviewNotification(opinion)
    notificationSent = true
  } catch (error) {
    console.error(`No se pudo enviar el aviso por email de la opinión #${opinion.id}:`, error)
  }
  res.status(201).json({ ...toApiReview(opinion, identity?.userId), notificationSent })
}

async function createReviewReport(req, res) {
  const opinionId = Number(req.params.id)
  const motivo = req.body?.reason
  const detalle = typeof req.body?.details === 'string' ? req.body.details.trim() : ''
  if (!Number.isInteger(opinionId) || opinionId < 1 || !validReportReasons.has(motivo) || detalle.length > 500) {
    res.status(400).json({ error: 'La denuncia no es válida.' })
    return
  }
  const opinion = await prisma.opinion.findUnique({
    where: { id: opinionId },
    select: { id: true, oculta: true, authUserId: true },
  })
  if (!opinion || opinion.oculta) {
    res.status(404).json({ error: 'No se encontró la opinión.' })
    return
  }
  const identity = await getReviewIdentity(req.get('authorization'))
  const tipo = req.body?.target === 'user' ? 'user' : 'content'
  if (tipo === 'user' && !opinion.authUserId) {
    res.status(400).json({ error: 'Esta opinión no tiene una cuenta vinculada para denunciar.' })
    return
  }
  await prisma.denunciaOpinion.create({
    data: {
      opinionId,
      reporterUserId: identity?.userId,
      reportedUserId: tipo === 'user' ? opinion.authUserId : null,
      tipo,
      motivo,
      detalle: detalle || null,
    },
  })
  res.status(202).json({ accepted: true })
}

async function blockReviewAuthor(req, res) {
  const identity = await getReviewIdentity(req.get('authorization'))
  if (!identity) {
    res.status(401).json({ error: 'Iniciá sesión para bloquear a un autor.' })
    return
  }
  const opinionId = Number(req.params.id)
  if (!Number.isInteger(opinionId) || opinionId < 1) {
    res.status(400).json({ error: 'La opinión solicitada no es válida.' })
    return
  }
  const opinion = await prisma.opinion.findUnique({
    where: { id: opinionId },
    select: { id: true, authUserId: true },
  })
  if (!opinion) {
    res.status(404).json({ error: 'No se encontró la opinión.' })
    return
  }
  if (opinion.authUserId === identity.userId) {
    res.status(400).json({ error: 'No podés bloquear tu propia cuenta.' })
    return
  }

  if (opinion.authUserId) {
    await prisma.bloqueoOpinion.upsert({
      where: {
        bloqueadorUserId_bloqueadoUserId: {
          bloqueadorUserId: identity.userId,
          bloqueadoUserId: opinion.authUserId,
        },
      },
      create: { bloqueadorUserId: identity.userId, bloqueadoUserId: opinion.authUserId },
      update: {},
    })
  } else {
    await prisma.bloqueoOpinion.upsert({
      where: {
        bloqueadorUserId_bloqueadaOpinionId: {
          bloqueadorUserId: identity.userId,
          bloqueadaOpinionId: opinionId,
        },
      },
      create: { bloqueadorUserId: identity.userId, bloqueadaOpinionId: opinionId },
      update: {},
    })
  }
  res.status(201).json({ blocked: true })
}

async function deleteAccount(req, res) {
  const identity = await getReviewIdentity(req.get('authorization'))
  if (!identity) {
    res.status(401).json({ error: 'Iniciá sesión para eliminar tu cuenta.' })
    return
  }

  await prisma.$transaction(async (transaction) => {
    const reviews = await transaction.opinion.findMany({
      where: { authUserId: identity.userId },
      select: { id: true },
    })
    const reviewIds = reviews.map((review) => review.id)
    await transaction.denunciaOpinion.deleteMany({
      where: {
        OR: [
          { reporterUserId: identity.userId },
          { reportedUserId: identity.userId },
          ...(reviewIds.length ? [{ opinionId: { in: reviewIds } }] : []),
        ],
      },
    })
    await transaction.bloqueoOpinion.deleteMany({
      where: {
        OR: [
          { bloqueadorUserId: identity.userId },
          { bloqueadoUserId: identity.userId },
        ],
      },
    })
    await transaction.opinion.deleteMany({ where: { authUserId: identity.userId } })
  })

  try {
    await deleteSupabaseUser(identity.userId)
  } catch (error) {
    error.message = 'Las opiniones asociadas se eliminaron, pero no se pudo cerrar la cuenta. Intentá nuevamente.'
    throw error
  }
  res.status(204).end()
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

async function listReviewReports(req, res) {
  const reports = await prisma.denunciaOpinion.findMany({
    where: { estado: 'pending' },
    include: { opinion: true },
    orderBy: { creadoEn: 'asc' },
    take: 100,
  })
  res.json(reports.map((report) => ({
    id: report.id,
    reason: report.motivo,
    target: report.tipo,
    details: report.detalle,
    createdAt: report.creadoEn,
    review: toApiReview(report.opinion),
  })))
}

async function resolveReviewReport(req, res) {
  const id = Number(req.params.id)
  const status = req.body?.status
  if (!Number.isInteger(id) || id < 1 || !['resolved', 'dismissed'].includes(status)) {
    res.status(400).json({ error: 'La actualización de la denuncia no es válida.' })
    return
  }
  const existing = await prisma.denunciaOpinion.findUnique({ where: { id } })
  if (!existing) {
    res.status(404).json({ error: 'No se encontró la denuncia.' })
    return
  }
  const report = await prisma.denunciaOpinion.update({ where: { id }, data: { estado: status } })
  res.json({ id: report.id, status: report.estado })
}

async function trackEvent(req, res) {
  const name = req.body?.name
  if (!validEvents.has(name)) {
    res.status(400).json({ error: 'El evento solicitado no está permitido.' })
    return
  }
  const dayKey = new Date().toISOString().slice(0, 10)
  const retentionCutoff = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000)
  await prisma.analitica.deleteMany({ where: { creadoEn: { lt: retentionCutoff } } })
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
    privacy: 'Las métricas se agrupan por día y tipo de evento. Los registros con más de 90 días se purgan al recibir una nueva medición; los proveedores de hosting pueden procesar datos técnicos de conexión.',
  })
}

module.exports = {
  createReview,
  createReviewReport,
  blockReviewAuthor,
  deleteAccount,
  deleteReview,
  getMetrics,
  listAdminReviews,
  listReviewReports,
  listReviews,
  listServices,
  resolveReviewReport,
  setReviewVisibility,
  trackEvent,
  updateService,
}
