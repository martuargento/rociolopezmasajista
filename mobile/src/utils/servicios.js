export const opcionesHorarios = Array.from({ length: 29 }, (_, index) => {
  const minutos = 7 * 60 + index * 30
  return `${String(Math.floor(minutos / 60)).padStart(2, '0')}:${String(minutos % 60).padStart(2, '0')}`
})

export const etiquetasCategoria = {
  cabinet: 'El gabinete',
  massage: 'Una sesión',
  certificate: 'Formación',
  general: 'Rocío López Masajes',
}

export function obtenerPresentacionServicio(servicio) {
  if (servicio.slug === 'pausa-alivio') {
    return {
      nombre: 'Alivio en la espalda',
      descripcion: 'Media hora enfocada únicamente en la espalda para soltar contracturas.',
    }
  }
  return { nombre: servicio.name, descripcion: servicio.description }
}
