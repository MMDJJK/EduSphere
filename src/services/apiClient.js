const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/$/, '')

// Short-lived JWT access token kept strictly in memory (never localStorage)
let inMemoryAccessToken = null
let refreshInFlight = null

export class ApiError extends Error {
  constructor(message, status = 500, details = null) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.details = details
  }
}

export function isBackendConfigured() {
  return Boolean(API_BASE_URL)
}

export function getApiBaseUrl() {
  return API_BASE_URL
}

export function setAccessToken(token) {
  inMemoryAccessToken = token || null
}

export function getAccessToken() {
  return inMemoryAccessToken
}

async function attemptTokenRefresh() {
  if (!API_BASE_URL) return null
  if (refreshInFlight) return refreshInFlight

  refreshInFlight = fetch(`${API_BASE_URL}/api/auth/refresh-token`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
  })
    .then(async (res) => {
      if (!res.ok) {
        inMemoryAccessToken = null
        return null
      }
      const json = await res.json().catch(() => null)
      const token = json?.data?.accessToken || json?.accessToken || null
      inMemoryAccessToken = token
      return json?.data || json
    })
    .catch(() => {
      inMemoryAccessToken = null
      return null
    })
    .finally(() => {
      refreshInFlight = null
    })

  return refreshInFlight
}

export async function apiRequest(path, options = {}, retryOn401 = true) {
  if (!API_BASE_URL) {
    throw new ApiError(
      'Backend API URL is not configured (VITE_API_BASE_URL).',
      503,
      { code: 'BACKEND_UNCONFIGURED' }
    )
  }

  const url = `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`
  const headers = {
    ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
    ...(inMemoryAccessToken ? { Authorization: `Bearer ${inMemoryAccessToken}` } : {}),
    ...options.headers,
  }

  const response = await fetch(url, {
    credentials: 'include',
    ...options,
    headers,
  })

  if (response.status === 401 && retryOn401 && !path.includes('/auth/login') && !path.includes('/auth/refresh-token')) {
    const refreshed = await attemptTokenRefresh()
    if (refreshed?.accessToken) {
      return apiRequest(path, options, false)
    }
  }

  const contentType = response.headers.get('content-type') || ''
  const payload = contentType.includes('application/json')
    ? await response.json().catch(() => null)
    : await response.text().catch(() => null)

  if (!response.ok) {
    const message =
      (payload && typeof payload === 'object' && (payload.message || payload.error)) ||
      `Request failed with status ${response.status}`
    throw new ApiError(message, response.status, payload)
  }

  if (payload && typeof payload === 'object' && 'success' in payload && 'data' in payload) {
    return {
      ...payload.data,
      message: payload.message,
      _raw: payload,
    }
  }

  return payload
}

export { attemptTokenRefresh }
