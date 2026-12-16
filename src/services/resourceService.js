import { apiRequest, isBackendConfigured } from './apiClient'
import { INITIAL_RESOURCES } from '../data/mockData'

export async function fetchResources(filters = {}) {
  if (isBackendConfigured()) {
    const params = new URLSearchParams(
      Object.entries(filters).filter(([, v]) => v && v !== 'All')
    ).toString()
    const res = await apiRequest(`/api/resources${params ? `?${params}` : ''}`)
    return res.resources || []
  }
  return INITIAL_RESOURCES
}

export async function fetchResourceById(id) {
  if (isBackendConfigured()) {
    const res = await apiRequest(`/api/resources/${id}`)
    return res.resource
  }
  return INITIAL_RESOURCES.find((r) => r.id === id) || null
}

export async function createResource(resourcePayload) {
  if (isBackendConfigured()) {
    const res = await apiRequest('/api/resources', {
      method: 'POST',
      body: resourcePayload instanceof FormData ? resourcePayload : JSON.stringify(resourcePayload),
    })
    return res.resource
  }
  return {
    ...resourcePayload,
    id: `res-${Date.now()}`,
    uploadDate: new Date().toISOString().slice(0, 10),
    downloads: 0,
    views: 1,
    rating: 5.0,
    ratingCount: 1,
    status: 'approved',
  }
}

export async function recordDownload(id) {
  if (isBackendConfigured()) {
    return apiRequest(`/api/resources/${id}/download`, { method: 'POST' })
  }
  return { ok: true }
}

export async function toggleBookmarkApi(resourceId, bookmarked) {
  if (!isBackendConfigured()) return { ok: true }
  return apiRequest(`/api/bookmarks/${resourceId}`, {
    method: bookmarked ? 'DELETE' : 'POST',
  })
}

export async function fetchDashboardSummary() {
  if (!isBackendConfigured()) return null
  return apiRequest('/api/dashboard')
}
