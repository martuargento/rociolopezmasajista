const prisma = require('../lib/prisma')

const eventosPermitidos = new Set(['page_view', 'booking_click', 'review_submitted'])

async function registrarEvento(req, res) {
  const nombreEvento = req.body?.name
  if (!eventosPermitidos.has(nombreEvento)) {
    res.status(400).json({ error: 'El evento solicitado no está permitido.' })
    return
  }
  const fechaClave = new Date().toISOString().slice(0, 10)
  const limiteRetencion = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000)
  await prisma.analitica.deleteMany({ where: { creadoEn: { lt: limiteRetencion } } })
  await prisma.analitica.create({ data: { nombre: nombreEvento, fecha: fechaClave } })
  res.status(202).json({ accepted: true })
}

async function obtenerMetricas(req, res) {
  const desde = new Date()
  desde.setUTCDate(desde.getUTCDate() - 29)
  const eventos = await prisma.analitica.groupBy({
    by: ['fecha', 'nombre'],
    where: { creadoEn: { gte: desde } },
    _count: { _all: true },
    orderBy: { fecha: 'asc' },
  })
  const cantidadOpiniones = await prisma.opinion.count()
  const cantidadContenidoVisible = await prisma.imagen.count({ where: { visible: true } })
  res.json({
    since: desde.toISOString().slice(0, 10),
    events: eventos.map(({ fecha, nombre, _count }) => ({ day: fecha, name: nombre, count: _count._all })),
    reviewsCount: cantidadOpiniones,
    visibleContentCount: cantidadContenidoVisible,
    privacy: 'Las métricas se agrupan por día y tipo de evento. Los registros con más de 90 días se purgan al recibir una nueva medición; los proveedores de hosting pueden procesar datos técnicos de conexión.',
  })
}

module.exports = { obtenerMetricas, registrarEvento }
