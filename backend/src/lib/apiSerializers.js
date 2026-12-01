function toApiAdministrator(administrador) {
  return { id: administrador.id, username: administrador.usuario }
}

function toApiService(servicio) {
  return {
    id: servicio.id,
    slug: servicio.slug,
    name: servicio.nombre,
    durationMinutes: servicio.duracionMinutos,
    description: servicio.descripcion,
    priceArs: servicio.precioArs,
    active: servicio.activo,
    sortOrder: servicio.orden,
    createdAt: servicio.creadoEn,
    updatedAt: servicio.actualizadoEn,
  }
}

function toApiReview(opinion, viewerUserId) {
  return {
    id: opinion.id,
    displayName: opinion.nombreVisible,
    rating: opinion.calificacion,
    comment: opinion.comentario,
    avatarUrl: opinion.avatarUrl,
    authProvider: opinion.proveedorAutenticacion,
    authenticatedAccount: opinion.cuentaAutenticada,
    authorLinked: Boolean(opinion.authUserId),
    isOwn: Boolean(viewerUserId && opinion.authUserId === viewerUserId),
    hidden: opinion.oculta,
    createdAt: opinion.creadoEn,
    updatedAt: opinion.actualizadoEn,
  }
}

function toApiGalleryItem(elemento) {
  return {
    id: elemento.id,
    type: elemento.tipo,
    category: elemento.categoria,
    caption: elemento.descripcion,
    source: elemento.origen,
    imageUrl: elemento.urlImagen,
    storageKey: elemento.claveAlmacenamiento,
    visible: elemento.visible,
    sortOrder: elemento.orden,
    createdAt: elemento.creadoEn,
    updatedAt: elemento.actualizadoEn,
  }
}

module.exports = {
  toApiAdministrator,
  toApiGalleryItem,
  toApiReview,
  toApiService,
}
