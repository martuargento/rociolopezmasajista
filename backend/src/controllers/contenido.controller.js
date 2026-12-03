const { randomUUID } = require('node:crypto')
const fs = require('node:fs/promises')
const path = require('node:path')
const { v2: cloudinary } = require('cloudinary')
const sharp = require('sharp')
const { serializarImagenApi } = require('../lib/serializadoresApi')
const prisma = require('../lib/prisma')
const { obtenerAlmacenamientoSupabase, almacenamientoSupabaseConfigurado } = require('../lib/supabaseStorage')
const { coincideFirmaImagen } = require('../middleware/cargaImagenes.middleware')

const directorioMultimedia = path.resolve(__dirname, '../../media')
const tiposPermitidos = new Set(['galeria', 'testimonio'])
const categoriasDestacadas = new Map([
  ['featured-hero', 'Portada principal'],
  ['featured-service-30', 'Servicio de 30 minutos'],
  ['featured-service-60', 'Servicio de 60 minutos'],
  ['featured-space', 'Foto del gabinete'],
])
const categoriasPermitidas = new Set(['cabinet', 'massage', 'certificate', 'general', ...categoriasDestacadas.keys()])

function cloudinaryConfigurado() {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME
    && process.env.CLOUDINARY_API_KEY
    && process.env.CLOUDINARY_API_SECRET,
  )
}

async function guardarImagen(archivo) {
  if (!coincideFirmaImagen(archivo.buffer, archivo.mimetype)) {
    const error = new Error('El archivo no coincide con un JPG, PNG o WebP válido.')
    error.statusCode = 415
    throw error
  }

  let imagenOptimizada
  try {
    imagenOptimizada = await sharp(archivo.buffer, { limitInputPixels: 40000000 })
      .rotate()
      .resize({ width: 1800, height: 1800, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 84 })
      .toBuffer()
  } catch (cause) {
    const error = new Error('No se pudo procesar la imagen. Probá con otro archivo.')
    error.statusCode = 415
    error.cause = cause
    throw error
  }

  if (almacenamientoSupabaseConfigurado()) {
    const nombreArchivo = `${randomUUID()}.webp`
    const almacenamiento = obtenerAlmacenamientoSupabase()
    const { error } = await almacenamiento.upload(nombreArchivo, imagenOptimizada, {
      cacheControl: '31536000',
      contentType: 'image/webp',
      upsert: false,
    })
    if (error) {
      const errorDeCarga = new Error('No se pudo guardar la imagen en Supabase Storage.')
      errorDeCarga.statusCode = 502
      errorDeCarga.cause = error
      throw errorDeCarga
    }

    return {
      urlImagen: almacenamiento.getPublicUrl(nombreArchivo).data.publicUrl,
      claveAlmacenamiento: `supabase:${nombreArchivo}`,
    }
  }

  if (cloudinaryConfigurado()) {
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
    })
    const resultado = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        { folder: 'rocio-masajes', resource_type: 'image', format: 'webp' },
        (error, imagenSubida) => error ? reject(error) : resolve(imagenSubida),
      )
      stream.end(imagenOptimizada)
    })
    return { urlImagen: resultado.secure_url, claveAlmacenamiento: resultado.public_id }
  }

  if (process.env.NODE_ENV === 'production') {
    const error = new Error('Configurá Supabase Storage o Cloudinary para almacenar imágenes en producción.')
    error.statusCode = 503
    throw error
  }

  const nombreArchivo = `${randomUUID()}.webp`
  await fs.mkdir(directorioMultimedia, { recursive: true })
  await fs.writeFile(path.join(directorioMultimedia, nombreArchivo), imagenOptimizada, { flag: 'wx' })
  return { urlImagen: `/media/${nombreArchivo}`, claveAlmacenamiento: `local:${nombreArchivo}` }
}

async function eliminarImagenAlmacenada(elemento) {
  if (elemento.claveAlmacenamiento.startsWith('local:')) {
    const nombreArchivo = path.basename(elemento.claveAlmacenamiento.slice('local:'.length))
    await fs.rm(path.join(directorioMultimedia, nombreArchivo), { force: true })
    return
  }

  if (elemento.claveAlmacenamiento.startsWith('supabase:')) {
    const nombreArchivo = path.basename(elemento.claveAlmacenamiento.slice('supabase:'.length))
    const { error } = await obtenerAlmacenamientoSupabase().remove([nombreArchivo])
    if (error) {
      throw new Error('No se pudo borrar la imagen de Supabase Storage.')
    }
    return
  }

  if (elemento.claveAlmacenamiento && cloudinaryConfigurado()) {
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
    })
    const resultado = await cloudinary.uploader.destroy(elemento.claveAlmacenamiento, { resource_type: 'image' })
    if (resultado.result !== 'ok' && resultado.result !== 'not found') {
      throw new Error('No se pudo borrar la imagen del almacenamiento.')
    }
  }
}

async function listarContenidoPublico(req, res) {
  const tipoContenido = req.query.type
  if (!tiposPermitidos.has(tipoContenido)) {
    res.status(400).json({ error: 'Tipo de contenido no válido.' })
    return
  }
  const elementos = await prisma.imagen.findMany({
    where: { tipo: tipoContenido, visible: true },
    orderBy: [{ orden: 'asc' }, { creadoEn: 'desc' }],
  })
  res.json(elementos.map(serializarImagenApi))
}

async function listarContenidoDestacado(req, res) {
  const elementos = await prisma.imagen.findMany({
    where: {
      tipo: 'galeria',
      visible: true,
      categoria: { in: [...categoriasDestacadas.keys()] },
    },
    orderBy: [{ orden: 'asc' }, { creadoEn: 'desc' }],
  })
  res.json(elementos.map(serializarImagenApi))
}

async function listarContenidoAdmin(req, res) {
  const tipoContenido = req.query.type
  if (!tiposPermitidos.has(tipoContenido)) {
    res.status(400).json({ error: 'Tipo de contenido no válido.' })
    return
  }
  const elementos = await prisma.imagen.findMany({
    where: { tipo: tipoContenido },
    orderBy: [{ orden: 'asc' }, { creadoEn: 'desc' }],
  })
  res.json(elementos.map(serializarImagenApi))
}

async function crearContenido(req, res) {
  if (!req.file) {
    res.status(400).json({ error: 'Seleccioná una imagen para cargar.' })
    return
  }

  const tipoContenido = req.body.type
  const categoria = req.body.category || 'general'
  if (!tiposPermitidos.has(tipoContenido) || !categoriasPermitidas.has(categoria)) {
    res.status(400).json({ error: 'Elegí una categoría de contenido válida.' })
    return
  }
  if (categoriasDestacadas.has(categoria)) {
    res.status(400).json({ error: 'Cargá la foto en la galería y asignale su ubicación desde el panel.' })
    return
  }

  const descripcion = typeof req.body.caption === 'string' ? req.body.caption.trim() : ''
  const origen = typeof req.body.source === 'string' ? req.body.source.trim() : ''
  if (descripcion.length > 240 || origen.length > 40) {
    res.status(400).json({ error: 'El texto supera el largo permitido.' })
    return
  }
  if (tipoContenido === 'testimonio' && !['WhatsApp', 'Facebook', ''].includes(origen)) {
    res.status(400).json({ error: 'El origen debe ser WhatsApp o Facebook.' })
    return
  }

  const imagenAlmacenada = await guardarImagen(req.file)
  try {
    const elemento = await prisma.imagen.create({
      data: {
        tipo: tipoContenido,
        categoria,
        descripcion,
        origen: origen,
        ...imagenAlmacenada,
      },
    })
    res.status(201).json(serializarImagenApi(elemento))
  } catch (error) {
    await eliminarImagenAlmacenada(imagenAlmacenada)
    throw error
  }
}

async function reordenarContenido(req, res) {
  const { type: tipoContenido, orderedIds: idsOrdenados } = req.body || {}
  if (
    !tiposPermitidos.has(tipoContenido)
    || !Array.isArray(idsOrdenados)
    || idsOrdenados.some((id) => !Number.isInteger(id) || id < 1)
    || new Set(idsOrdenados).size !== idsOrdenados.length
  ) {
    res.status(400).json({ error: 'La lista de orden no es válida.' })
    return
  }

  const elementosExistentes = await prisma.imagen.findMany({
    where: { tipo: tipoContenido },
    select: { id: true },
  })
  const idsOrdenadosSet = new Set(idsOrdenados)
  if (
    elementosExistentes.length !== idsOrdenados.length
    || elementosExistentes.some((elemento) => !idsOrdenadosSet.has(elemento.id))
  ) {
    res.status(400).json({ error: 'El orden debe incluir todas las imágenes de esta sección.' })
    return
  }

  if (idsOrdenados.length) {
    await prisma.$transaction(
      idsOrdenados.map((id, orden) => prisma.imagen.update({
        where: { id },
        data: { orden },
      })),
    )
  }

  const elementos = await prisma.imagen.findMany({
    where: { tipo: tipoContenido },
    orderBy: [{ orden: 'asc' }, { creadoEn: 'desc' }],
  })
  res.json(elementos.map(serializarImagenApi))
}

async function actualizarContenido(req, res) {
  const id = Number(req.params.id)
  const {
    caption: descripcion,
    source: origen,
    visible,
    sortOrder: orden,
    category: categoria,
  } = req.body || {}
  if (!Number.isInteger(id) || id < 1) {
    res.status(400).json({ error: 'El contenido solicitado no es válido.' })
    return
  }
  if (descripcion !== undefined && (typeof descripcion !== 'string' || descripcion.trim().length > 240)) {
    res.status(400).json({ error: 'El texto debe tener hasta 240 caracteres.' })
    return
  }
  if (origen !== undefined && (typeof origen !== 'string' || origen.trim().length > 40)) {
    res.status(400).json({ error: 'El origen debe tener hasta 40 caracteres.' })
    return
  }
  if (visible !== undefined && typeof visible !== 'boolean') {
    res.status(400).json({ error: 'El estado de publicación no es válido.' })
    return
  }
  if (orden !== undefined && (!Number.isInteger(orden) || orden < 0)) {
    res.status(400).json({ error: 'El orden debe ser un entero positivo.' })
    return
  }
  if (categoria !== undefined && !categoriasPermitidas.has(categoria)) {
    res.status(400).json({ error: 'La categoría no es válida.' })
    return
  }
  const existente = await prisma.imagen.findUnique({ where: { id } })
  if (!existente) {
    res.status(404).json({ error: 'No se encontró el contenido.' })
    return
  }
  if (categoria !== undefined && categoriasDestacadas.has(categoria)) {
    if (existente.tipo !== 'galeria') {
      res.status(400).json({ error: 'Solo las fotos de la galería pueden ocupar una ubicación destacada.' })
      return
    }
    if (visible === false || (visible === undefined && !existente.visible)) {
      res.status(400).json({ error: 'Publicá la foto antes de asignarla a una ubicación destacada.' })
      return
    }
  }
  const datos = {}
  if (descripcion !== undefined) datos.descripcion = descripcion.trim()
  if (origen !== undefined) datos.origen = origen.trim()
  if (visible !== undefined) datos.visible = visible
  if (orden !== undefined) datos.orden = orden
  if (categoria !== undefined) datos.categoria = categoria
  if (visible === false && categoriasDestacadas.has(existente.categoria) && categoria === undefined) {
    datos.categoria = 'general'
  }
  const elemento = categoria !== undefined && categoriasDestacadas.has(categoria)
    ? await prisma.$transaction(async (transaccion) => {
      await transaccion.imagen.updateMany({
        where: { tipo: 'galeria', categoria: categoria, id: { not: id } },
        data: { categoria: 'general' },
      })
      return transaccion.imagen.update({ where: { id }, data: datos })
    })
    : await prisma.imagen.update({ where: { id }, data: datos })
  res.json(serializarImagenApi(elemento))
}

async function eliminarContenido(req, res) {
  const id = Number(req.params.id)
  if (!Number.isInteger(id) || id < 1) {
    res.status(400).json({ error: 'El contenido solicitado no es válido.' })
    return
  }
  const elemento = await prisma.imagen.findUnique({ where: { id } })
  if (!elemento) {
    res.status(404).json({ error: 'No se encontró el contenido.' })
    return
  }
  await eliminarImagenAlmacenada(elemento)
  await prisma.imagen.delete({ where: { id } })
  res.status(204).end()
}

module.exports = {
  actualizarContenido,
  crearContenido,
  eliminarContenido,
  eliminarImagenAlmacenada,
  listarContenidoAdmin,
  listarContenidoDestacado,
  listarContenidoPublico,
  reordenarContenido,
}
