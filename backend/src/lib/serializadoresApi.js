function serializarAdministradorApi(administrador) {
  return { id: administrador.id, username: administrador.usuario }
}

function serializarServicioApi(servicio) {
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

function serializarOpinionApi(opinion, idUsuarioVisualizador) {
  return {
    id: opinion.id,
    displayName: opinion.nombreVisible,
    rating: opinion.calificacion,
    comment: opinion.comentario,
    avatarUrl: opinion.avatarUrl,
    authProvider: opinion.proveedorAutenticacion,
    authenticatedAccount: opinion.cuentaAutenticada,
    authorLinked: Boolean(opinion.authUserId),
    isOwn: Boolean(idUsuarioVisualizador && opinion.authUserId === idUsuarioVisualizador),
    hidden: opinion.oculta,
    createdAt: opinion.creadoEn,
    updatedAt: opinion.actualizadoEn,
  }
}

function serializarImagenApi(elemento) {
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
  serializarAdministradorApi,
  serializarImagenApi,
  serializarOpinionApi,
  serializarServicioApi,
}
