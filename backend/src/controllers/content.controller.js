const { randomUUID } = require('node:crypto')
const fs = require('node:fs/promises')
const path = require('node:path')
const { v2: cloudinary } = require('cloudinary')
const sharp = require('sharp')
const { toApiGalleryItem } = require('../lib/apiSerializers')
const prisma = require('../lib/prisma')
const { getSupabaseStorage, isSupabaseStorageConfigured } = require('../lib/supabaseStorage')
const { matchesImageSignature } = require('../middleware/upload')

const mediaDirectory = path.resolve(__dirname, '../../media')
const allowedTypes = new Set(['gallery', 'testimonial'])
const featuredCategories = new Map([
  ['featured-hero', 'Portada principal'],
  ['featured-service-30', 'Servicio de 30 minutos'],
  ['featured-service-60', 'Servicio de 60 minutos'],
  ['featured-space', 'Foto del gabinete'],
])
const allowedCategories = new Set(['cabinet', 'massage', 'certificate', 'general', ...featuredCategories.keys()])

function cloudinaryConfigured() {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME
    && process.env.CLOUDINARY_API_KEY
    && process.env.CLOUDINARY_API_SECRET,
  )
}

async function storeImage(file) {
  if (!matchesImageSignature(file.buffer, file.mimetype)) {
    const error = new Error('El archivo no coincide con un JPG, PNG o WebP válido.')
    error.statusCode = 415
    throw error
  }

  let optimizedBuffer
  try {
    optimizedBuffer = await sharp(file.buffer, { limitInputPixels: 40000000 })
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

  if (isSupabaseStorageConfigured()) {
    const fileName = `${randomUUID()}.webp`
    const storage = getSupabaseStorage()
    const { error } = await storage.upload(fileName, optimizedBuffer, {
      cacheControl: '31536000',
      contentType: 'image/webp',
      upsert: false,
    })
    if (error) {
      const uploadError = new Error('No se pudo guardar la imagen en Supabase Storage.')
      uploadError.statusCode = 502
      uploadError.cause = error
      throw uploadError
    }

    return {
      urlImagen: storage.getPublicUrl(fileName).data.publicUrl,
      claveAlmacenamiento: `supabase:${fileName}`,
    }
  }

  if (cloudinaryConfigured()) {
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
    })
    const result = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        { folder: 'rocio-masajes', resource_type: 'image', format: 'webp' },
        (error, uploaded) => error ? reject(error) : resolve(uploaded),
      )
      stream.end(optimizedBuffer)
    })
    return { urlImagen: result.secure_url, claveAlmacenamiento: result.public_id }
  }

  if (process.env.NODE_ENV === 'production') {
    const error = new Error('Configurá Supabase Storage o Cloudinary para almacenar imágenes en producción.')
    error.statusCode = 503
    throw error
  }

  const fileName = `${randomUUID()}.webp`
  await fs.mkdir(mediaDirectory, { recursive: true })
  await fs.writeFile(path.join(mediaDirectory, fileName), optimizedBuffer, { flag: 'wx' })
  return { urlImagen: `/media/${fileName}`, claveAlmacenamiento: `local:${fileName}` }
}

async function deleteStoredImage(item) {
  if (item.claveAlmacenamiento.startsWith('local:')) {
    const fileName = path.basename(item.claveAlmacenamiento.slice('local:'.length))
    await fs.rm(path.join(mediaDirectory, fileName), { force: true })
    return
  }

  if (item.claveAlmacenamiento.startsWith('supabase:')) {
    const fileName = path.basename(item.claveAlmacenamiento.slice('supabase:'.length))
    const { error } = await getSupabaseStorage().remove([fileName])
    if (error) {
      throw new Error('No se pudo borrar la imagen de Supabase Storage.')
    }
    return
  }

  if (item.claveAlmacenamiento && cloudinaryConfigured()) {
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
    })
    const result = await cloudinary.uploader.destroy(item.claveAlmacenamiento, { resource_type: 'image' })
    if (result.result !== 'ok' && result.result !== 'not found') {
      throw new Error('No se pudo borrar la imagen del almacenamiento.')
    }
  }
}

async function listPublic(req, res) {
  const type = req.query.type
  if (!allowedTypes.has(type)) {
    res.status(400).json({ error: 'Tipo de contenido no válido.' })
    return
  }
  const items = await prisma.imagen.findMany({
    where: { tipo: type, visible: true },
    orderBy: [{ orden: 'asc' }, { creadoEn: 'desc' }],
  })
  res.json(items.map(toApiGalleryItem))
}

async function listFeatured(req, res) {
  const items = await prisma.imagen.findMany({
    where: {
      tipo: 'gallery',
      visible: true,
      categoria: { in: [...featuredCategories.keys()] },
    },
    orderBy: [{ orden: 'asc' }, { creadoEn: 'desc' }],
  })
  res.json(items.map(toApiGalleryItem))
}

async function listAdmin(req, res) {
  const type = req.query.type
  if (!allowedTypes.has(type)) {
    res.status(400).json({ error: 'Tipo de contenido no válido.' })
    return
  }
  const items = await prisma.imagen.findMany({
    where: { tipo: type },
    orderBy: [{ orden: 'asc' }, { creadoEn: 'desc' }],
  })
  res.json(items.map(toApiGalleryItem))
}

async function create(req, res) {
  if (!req.file) {
    res.status(400).json({ error: 'Seleccioná una imagen para cargar.' })
    return
  }

  const type = req.body.type
  const category = req.body.category || 'general'
  if (!allowedTypes.has(type) || !allowedCategories.has(category)) {
    res.status(400).json({ error: 'Elegí una categoría de contenido válida.' })
    return
  }
  if (featuredCategories.has(category)) {
    res.status(400).json({ error: 'Cargá la foto en la galería y asignale su ubicación desde el panel.' })
    return
  }

  const caption = typeof req.body.caption === 'string' ? req.body.caption.trim() : ''
  const source = typeof req.body.source === 'string' ? req.body.source.trim() : ''
  if (caption.length > 240 || source.length > 40) {
    res.status(400).json({ error: 'El texto supera el largo permitido.' })
    return
  }
  if (type === 'testimonial' && !['WhatsApp', 'Facebook', ''].includes(source)) {
    res.status(400).json({ error: 'El origen debe ser WhatsApp o Facebook.' })
    return
  }

  const stored = await storeImage(req.file)
  try {
    const item = await prisma.imagen.create({
      data: {
        tipo: type,
        categoria: category,
        descripcion: caption,
        origen: source,
        ...stored,
      },
    })
    res.status(201).json(toApiGalleryItem(item))
  } catch (error) {
    await deleteStoredImage(stored)
    throw error
  }
}

async function reorder(req, res) {
  const { type, orderedIds } = req.body || {}
  if (
    !allowedTypes.has(type)
    || !Array.isArray(orderedIds)
    || orderedIds.some((id) => !Number.isInteger(id) || id < 1)
    || new Set(orderedIds).size !== orderedIds.length
  ) {
    res.status(400).json({ error: 'La lista de orden no es válida.' })
    return
  }

  const existingItems = await prisma.imagen.findMany({
    where: { tipo: type },
    select: { id: true },
  })
  const orderedIdSet = new Set(orderedIds)
  if (
    existingItems.length !== orderedIds.length
    || existingItems.some((item) => !orderedIdSet.has(item.id))
  ) {
    res.status(400).json({ error: 'El orden debe incluir todas las imágenes de esta sección.' })
    return
  }

  if (orderedIds.length) {
    await prisma.$transaction(
      orderedIds.map((id, orden) => prisma.imagen.update({
        where: { id },
        data: { orden },
      })),
    )
  }

  const items = await prisma.imagen.findMany({
    where: { tipo: type },
    orderBy: [{ orden: 'asc' }, { creadoEn: 'desc' }],
  })
  res.json(items.map(toApiGalleryItem))
}

async function update(req, res) {
  const id = Number(req.params.id)
  const { caption, source, visible, sortOrder, category } = req.body || {}
  if (!Number.isInteger(id) || id < 1) {
    res.status(400).json({ error: 'El contenido solicitado no es válido.' })
    return
  }
  if (caption !== undefined && (typeof caption !== 'string' || caption.trim().length > 240)) {
    res.status(400).json({ error: 'El texto debe tener hasta 240 caracteres.' })
    return
  }
  if (source !== undefined && (typeof source !== 'string' || source.trim().length > 40)) {
    res.status(400).json({ error: 'El origen debe tener hasta 40 caracteres.' })
    return
  }
  if (visible !== undefined && typeof visible !== 'boolean') {
    res.status(400).json({ error: 'El estado de publicación no es válido.' })
    return
  }
  if (sortOrder !== undefined && (!Number.isInteger(sortOrder) || sortOrder < 0)) {
    res.status(400).json({ error: 'El orden debe ser un entero positivo.' })
    return
  }
  if (category !== undefined && !allowedCategories.has(category)) {
    res.status(400).json({ error: 'La categoría no es válida.' })
    return
  }
  const existing = await prisma.imagen.findUnique({ where: { id } })
  if (!existing) {
    res.status(404).json({ error: 'No se encontró el contenido.' })
    return
  }
  if (category !== undefined && featuredCategories.has(category)) {
    if (existing.tipo !== 'gallery') {
      res.status(400).json({ error: 'Solo las fotos de la galería pueden ocupar una ubicación destacada.' })
      return
    }
    if (visible === false || (visible === undefined && !existing.visible)) {
      res.status(400).json({ error: 'Publicá la foto antes de asignarla a una ubicación destacada.' })
      return
    }
  }
  const data = {}
  if (caption !== undefined) data.descripcion = caption.trim()
  if (source !== undefined) data.origen = source.trim()
  if (visible !== undefined) data.visible = visible
  if (sortOrder !== undefined) data.orden = sortOrder
  if (category !== undefined) data.categoria = category
  if (visible === false && featuredCategories.has(existing.categoria) && category === undefined) {
    data.categoria = 'general'
  }
  const item = category !== undefined && featuredCategories.has(category)
    ? await prisma.$transaction(async (transaction) => {
      await transaction.imagen.updateMany({
        where: { tipo: 'gallery', categoria: category, id: { not: id } },
        data: { categoria: 'general' },
      })
      return transaction.imagen.update({ where: { id }, data })
    })
    : await prisma.imagen.update({ where: { id }, data })
  res.json(toApiGalleryItem(item))
}

async function remove(req, res) {
  const id = Number(req.params.id)
  if (!Number.isInteger(id) || id < 1) {
    res.status(400).json({ error: 'El contenido solicitado no es válido.' })
    return
  }
  const item = await prisma.imagen.findUnique({ where: { id } })
  if (!item) {
    res.status(404).json({ error: 'No se encontró el contenido.' })
    return
  }
  await deleteStoredImage(item)
  await prisma.imagen.delete({ where: { id } })
  res.status(204).end()
}

module.exports = { create, deleteStoredImage, listAdmin, listFeatured, listPublic, remove, reorder, update }
