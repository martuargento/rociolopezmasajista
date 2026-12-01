const apiBase = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')

export async function apiRequest(path, options = {}) {
  const { token, ...requestOptions } = options
  const headers = new Headers(options.headers || {})
  if (token) headers.set('Authorization', `Bearer ${token}`)
  if (options.body && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json')
  }

  const response = await fetch(`${apiBase}${path}`, {
    ...requestOptions,
    headers,
    body: options.body instanceof FormData ? options.body : options.body ? JSON.stringify(options.body) : undefined,
  })

  if (response.status === 204) return null
  const data = await response.json()
  if (!response.ok) {
    throw new Error(data.error || `La solicitud falló (${response.status}).`)
  }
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
