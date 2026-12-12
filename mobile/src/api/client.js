import axios from 'axios'
import { Platform } from 'react-native'

const urlBaseApi = (
  process.env.EXPO_PUBLIC_API_URL
  || (Platform.OS === 'android' ? 'http://10.0.2.2:8000' : 'http://localhost:8000')
).replace(/\/+$/, '')

const api = axios.create({
  baseURL: urlBaseApi,
  timeout: 15000,
})

export async function solicitarApi(ruta, opciones = {}) {
  const { token, body, ...opcionesSolicitud } = opciones
  try {
    const respuesta = await api.request({
      ...opcionesSolicitud,
      url: ruta,
      data: body,
      headers: {
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...opcionesSolicitud.headers,
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    })
    if (respuesta.status === 204) return null
    return respuesta.data
  } catch (error) {
    const estado = error.response?.status
    const mensaje = error.response?.data?.error
      || (estado ? `La solicitud falló (${estado}).` : error.message)
    throw new Error(mensaje)
  }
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
