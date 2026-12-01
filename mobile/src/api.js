const apiBase = (process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8000').replace(/\/$/, '')

export async function apiRequest(path, options = {}) {
  const { token, ...requestOptions } = options
  const headers = {
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...options.headers,
  }
  if (token) headers.Authorization = `Bearer ${token}`

  const response = await fetch(`${apiBase}${path}`, {
    ...requestOptions,
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
  })

  if (response.status === 204) return null
  const data = await response.json()
  if (!response.ok) throw new Error(data.error || `La solicitud falló (${response.status}).`)
  return data
}

export function apiImageUrl(url) {
  if (!url) return ''
  return /^https?:\/\//i.test(url) ? url : `${apiBase}${url}`
}

export async function trackEvent(name) {
  try {
    await apiRequest('/api/analytics', { method: 'POST', body: { name } })
  } catch (error) {
    console.error('No se pudo registrar la métrica:', error)
  }
}
