const prisma = require('../lib/prisma')
const { serializarServicioApi } = require('../lib/serializadoresApi')

async function listarServicios(req, res) {
  const servicios = await prisma.servicio.findMany({
    where: { activo: true },
    orderBy: [{ orden: 'asc' }, { duracionMinutos: 'desc' }],
  })
  res.json(servicios.map(serializarServicioApi))
}

async function actualizarServicio(req, res) {
  const id = Number(req.params.id)
  const precioArs = req.body?.priceArs
  if (!Number.isInteger(id) || id < 1) {
    res.status(400).json({ error: 'El servicio solicitado no es válido.' })
    return
  }
  if (!Number.isInteger(precioArs) || precioArs < 0 || precioArs > 100000000) {
    res.status(400).json({ error: 'El precio debe ser un importe válido en pesos.' })
    return
  }
  const servicioExistente = await prisma.servicio.findUnique({ where: { id } })
  if (!servicioExistente) {
    res.status(404).json({ error: 'No se encontró el servicio.' })
    return
  }
  const servicio = await prisma.servicio.update({ where: { id }, data: { precioArs } })
  res.json(serializarServicioApi(servicio))
}

module.exports = { actualizarServicio, listarServicios }
