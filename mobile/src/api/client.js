const urlBaseApi = (process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8000').replace(/\/$/, '')

export async function solicitarApi(ruta, opciones = {}) {
  const { token, ...opcionesSolicitud } = opciones
  const encabezados = {
    ...(opciones.body ? { 'Content-Type': 'application/json' } : {}),
    ...opciones.headers,
  }
  if (token) encabezados.Authorization = `Bearer ${token}`

  const respuesta = await fetch(`${urlBaseApi}${ruta}`, {
    ...opcionesSolicitud,
    headers: encabezados,
    body: opciones.body ? JSON.stringify(opciones.body) : undefined,
  })

  if (respuesta.status === 204) return null
  const datos = await respuesta.json()
  if (!respuesta.ok) throw new Error(datos.error || `La solicitud falló (${respuesta.status}).`)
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
