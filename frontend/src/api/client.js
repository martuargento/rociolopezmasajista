const urlBaseApi = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')

export async function solicitarApi(ruta, opciones = {}) {
  const { token, ...opcionesSolicitud } = opciones
  const encabezados = new Headers(opciones.headers || {})
  if (token) encabezados.set('Authorization', `Bearer ${token}`)
  if (opciones.body && !(opciones.body instanceof FormData)) {
    encabezados.set('Content-Type', 'application/json')
  }

  const respuesta = await fetch(`${urlBaseApi}${ruta}`, {
    ...opcionesSolicitud,
    headers: encabezados,
    body: opciones.body instanceof FormData ? opciones.body : opciones.body ? JSON.stringify(opciones.body) : undefined,
  })

  if (respuesta.status === 204) return null
  const datos = await respuesta.json()
  if (!respuesta.ok) {
    throw new Error(datos.error || `La solicitud falló (${respuesta.status}).`)
  }
  return datos
}

export function urlImagenApi(url) {
  if (!url) return ''
  return /^https?:\/\//i.test(url) ? url : `${urlBaseApi}${url}`
}

export async function registrarEvento(nombre) {
  try {
    await solicitarApi('/api/analytics', { method: 'POST', body: { name: nombre } })
  } catch (error) {
    console.error('No se pudo registrar la métrica:', error)
  }
}
