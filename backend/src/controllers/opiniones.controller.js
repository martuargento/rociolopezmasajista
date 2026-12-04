const prisma = require('../lib/prisma')
const { serializarOpinionApi } = require('../lib/serializadoresApi')
const { enviarAvisoOpinion } = require('../lib/notificacionesOpiniones')
const { eliminarUsuarioSupabase, obtenerIdentidadOpinion } = require('../lib/supabaseAuth')

const motivosDenunciaPermitidos = new Set(['harassment', 'privacy', 'spam', 'other'])
const versionTerminosOpiniones = '2026-12-03-2'

async function listarOpiniones(req, res) {
  const identidad = await obtenerIdentidadOpinion(req.get('authorization'))
  const where = { oculta: false }
  if (identidad) {
    const bloqueos = await prisma.bloqueoOpinion.findMany({
      where: { bloqueadorUserId: identidad.userId },
      select: { bloqueadoUserId: true, bloqueadaOpinionId: true },
    })
    const idsUsuariosBloqueados = bloqueos.map((bloqueo) => bloqueo.bloqueadoUserId).filter(Boolean)
    const idsOpinionesBloqueadas = bloqueos.map((bloqueo) => bloqueo.bloqueadaOpinionId).filter(Boolean)
    const exclusiones = []
    if (idsUsuariosBloqueados.length) exclusiones.push({ authUserId: { in: idsUsuariosBloqueados } })
    if (idsOpinionesBloqueadas.length) exclusiones.push({ id: { in: idsOpinionesBloqueadas } })
    if (exclusiones.length) where.NOT = exclusiones
  }
  const opiniones = await prisma.opinion.findMany({
    where,
    orderBy: { creadoEn: 'desc' },
    take: 100,
  })
  res.json(opiniones.map((opinion) => serializarOpinionApi(opinion, identidad?.userId)))
}

async function listarOpinionesAdmin(req, res) {
  const opiniones = await prisma.opinion.findMany({ orderBy: { creadoEn: 'desc' }, take: 300 })
  res.json(opiniones.map(serializarOpinionApi))
}

async function crearOpinion(req, res) {
  const identidad = await obtenerIdentidadOpinion(req.get('authorization'))
  const nombreInvitado = typeof req.body?.displayName === 'string'
    ? req.body.displayName.trim().replace(/\s+/g, ' ')
    : ''
  const comentario = typeof req.body?.comment === 'string' ? req.body.comment.trim() : ''
  const calificacion = req.body?.rating
  const nombreVisible = identidad ? identidad.displayName : nombreInvitado

  if (!Number.isInteger(calificacion) || calificacion < 1 || calificacion > 5) {
    res.status(400).json({ error: 'Elegí una calificación de 1 a 5 estrellas.' })
    return
  }
  if (req.body?.termsVersion !== versionTerminosOpiniones) {
    res.status(400).json({ error: 'Aceptá los términos de opiniones vigentes para publicar.' })
    return
  }
  if (!identidad && nombreInvitado.split(' ').filter(Boolean).length < 2) {
    res.status(400).json({ error: 'Ingresá tu nombre y apellido para publicar como invitado.' })
    return
  }
  if (!identidad && nombreVisible.length > 80) {
    res.status(400).json({ error: 'El nombre y apellido no pueden superar 80 caracteres.' })
    return
  }
  if ((comentario.length > 0 && comentario.length < 4) || comentario.length > 1200) {
    res.status(400).json({ error: 'El comentario debe tener entre 4 y 1200 caracteres, o quedar vacío.' })
    return
  }

  const opinion = await prisma.opinion.create({
    data: {
      nombreVisible,
      calificacion,
      comentario,
      avatarUrl: identidad?.avatarUrl,
      proveedorAutenticacion: identidad?.provider,
      cuentaAutenticada: Boolean(identidad),
      authUserId: identidad?.userId,
      terminosVersion: versionTerminosOpiniones,
    },
  })
  let avisoEnviado = false
  try {
    await enviarAvisoOpinion(opinion)
    avisoEnviado = true
  } catch (error) {
    console.error(`No se pudo enviar el aviso por email de la opinión #${opinion.id}:`, error)
  }
  res.status(201).json({ ...serializarOpinionApi(opinion, identidad?.userId), notificationSent: avisoEnviado })
}

async function crearDenunciaOpinion(req, res) {
  const opinionId = Number(req.params.id)
  const motivo = req.body?.reason
  const detalle = typeof req.body?.details === 'string' ? req.body.details.trim() : ''
  if (!Number.isInteger(opinionId) || opinionId < 1 || !motivosDenunciaPermitidos.has(motivo) || detalle.length > 500) {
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
  const identidad = await obtenerIdentidadOpinion(req.get('authorization'))
  const tipo = req.body?.target === 'user' ? 'user' : 'content'
  if (tipo === 'user' && !opinion.authUserId) {
    res.status(400).json({ error: 'Esta opinión no tiene una cuenta vinculada para denunciar.' })
    return
  }
  await prisma.denunciaOpinion.create({
    data: {
      opinionId,
      reporterUserId: identidad?.userId,
      reportedUserId: tipo === 'user' ? opinion.authUserId : null,
      tipo,
      motivo,
      detalle: detalle || null,
    },
  })
  res.status(202).json({ accepted: true })
}

async function bloquearAutorOpinion(req, res) {
  const identidad = await obtenerIdentidadOpinion(req.get('authorization'))
  if (!identidad) {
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
  if (opinion.authUserId === identidad.userId) {
    res.status(400).json({ error: 'No podés bloquear tu propia cuenta.' })
    return
  }

  if (opinion.authUserId) {
    await prisma.bloqueoOpinion.upsert({
      where: {
        bloqueadorUserId_bloqueadoUserId: {
          bloqueadorUserId: identidad.userId,
          bloqueadoUserId: opinion.authUserId,
        },
      },
      create: { bloqueadorUserId: identidad.userId, bloqueadoUserId: opinion.authUserId },
      update: {},
    })
  } else {
    await prisma.bloqueoOpinion.upsert({
      where: {
        bloqueadorUserId_bloqueadaOpinionId: {
          bloqueadorUserId: identidad.userId,
          bloqueadaOpinionId: opinionId,
        },
      },
      create: { bloqueadorUserId: identidad.userId, bloqueadaOpinionId: opinionId },
      update: {},
    })
  }
  res.status(201).json({ blocked: true })
}

async function eliminarCuenta(req, res) {
  const identidad = await obtenerIdentidadOpinion(req.get('authorization'))
  if (!identidad) {
    res.status(401).json({ error: 'Iniciá sesión para eliminar tu cuenta.' })
    return
  }

  await prisma.$transaction(async (transaccion) => {
    const opiniones = await transaccion.opinion.findMany({
      where: { authUserId: identidad.userId },
      select: { id: true },
    })
    const idsOpiniones = opiniones.map((opinion) => opinion.id)
    await transaccion.denunciaOpinion.deleteMany({
      where: {
        OR: [
          { reporterUserId: identidad.userId },
          { reportedUserId: identidad.userId },
          ...(idsOpiniones.length ? [{ opinionId: { in: idsOpiniones } }] : []),
        ],
      },
    })
    await transaccion.bloqueoOpinion.deleteMany({
      where: {
        OR: [
          { bloqueadorUserId: identidad.userId },
          { bloqueadoUserId: identidad.userId },
        ],
      },
    })
    await transaccion.opinion.deleteMany({ where: { authUserId: identidad.userId } })
  })

  try {
    await eliminarUsuarioSupabase(identidad.userId)
  } catch (error) {
    error.message = 'Las opiniones asociadas se eliminaron, pero no se pudo cerrar la cuenta. Intentá nuevamente.'
    throw error
  }
  res.status(204).end()
}

async function cambiarVisibilidadOpinion(req, res) {
  const id = Number(req.params.id)
  const hidden = req.body?.hidden
  if (!Number.isInteger(id) || id < 1 || typeof hidden !== 'boolean') {
    res.status(400).json({ error: 'La solicitud de moderación no es válida.' })
    return
  }
  const existente = await prisma.opinion.findUnique({ where: { id } })
  if (!existente) {
    res.status(404).json({ error: 'No se encontró la opinión.' })
    return
  }
  const opinion = await prisma.opinion.update({ where: { id }, data: { oculta: hidden } })
  res.json(serializarOpinionApi(opinion))
}

async function eliminarOpinion(req, res) {
  const id = Number(req.params.id)
  if (!Number.isInteger(id) || id < 1) {
    res.status(400).json({ error: 'La reseña solicitada no es válida.' })
    return
  }
  const existente = await prisma.opinion.findUnique({ where: { id } })
  if (!existente) {
    res.status(404).json({ error: 'No se encontró la opinión.' })
    return
  }
  await prisma.opinion.delete({ where: { id } })
  res.status(204).end()
}

async function listarDenunciasOpinion(req, res) {
  const denuncias = await prisma.denunciaOpinion.findMany({
    where: { estado: 'pending' },
    include: { opinion: true },
    orderBy: { creadoEn: 'asc' },
    take: 100,
  })
  res.json(denuncias.map((denuncia) => ({
    id: denuncia.id,
    reason: denuncia.motivo,
    target: denuncia.tipo,
    details: denuncia.detalle,
    createdAt: denuncia.creadoEn,
    review: serializarOpinionApi(denuncia.opinion),
  })))
}

async function resolverDenunciaOpinion(req, res) {
  const id = Number(req.params.id)
  const estado = req.body?.status
  if (!Number.isInteger(id) || id < 1 || !['resolved', 'dismissed'].includes(estado)) {
    res.status(400).json({ error: 'La actualización de la denuncia no es válida.' })
    return
  }
  const existente = await prisma.denunciaOpinion.findUnique({ where: { id } })
  if (!existente) {
    res.status(404).json({ error: 'No se encontró la denuncia.' })
    return
  }
  const denuncia = await prisma.denunciaOpinion.update({ where: { id }, data: { estado } })
  res.json({ id: denuncia.id, status: denuncia.estado })
}

module.exports = {
  bloquearAutorOpinion,
  cambiarVisibilidadOpinion,
  crearDenunciaOpinion,
  crearOpinion,
  eliminarCuenta,
  eliminarOpinion,
  listarDenunciasOpinion,
  listarOpiniones,
  listarOpinionesAdmin,
  resolverDenunciaOpinion,
}
