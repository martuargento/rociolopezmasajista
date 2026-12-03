export const horariosTurno = Array.from({ length: 27 }, (_, index) => {
  const minutos = 8 * 60 + index * 30
  return `${String(Math.floor(minutos / 60)).padStart(2, '0')}:${String(minutos % 60).padStart(2, '0')}`
})

const presentacionesPorDuracion = {
  60: {
    nombre: 'Masajes con piedras calientes',
    tipoSesion: 'SESIÓN / HORA COMPLETA',
    resumen: 'Una experiencia completa para aflojar tensiones y recuperar el bienestar de pies a cabeza.',
    detalle: 'Masaje completo con piedras calientes',
  },
  30: {
    nombre: 'Alivio en la espalda',
    tipoSesion: 'SESIÓN / MEDIA HORA',
    resumen: 'Media hora enfocada únicamente en la espalda para soltar contracturas.',
    detalle: '30 minutos · Únicamente espalda',
  },
}

export function obtenerPresentacionServicio(servicio) {
  return presentacionesPorDuracion[servicio.durationMinutes] || {
    nombre: servicio.name,
    tipoSesion: `SESIÓN / ${servicio.durationMinutes} MIN`,
    resumen: servicio.description,
    detalle: servicio.description,
  }
}
