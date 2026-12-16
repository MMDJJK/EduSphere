import { apiRequest, isBackendConfigured } from './apiClient'

export async function fetchAdminOverview() {
  if (isBackendConfigured()) {
    return apiRequest('/api/admin/dashboard')
  }
  return null
}

export async function moderatePeerSubmission(submissionId, decision, reason = '') {
  if (isBackendConfigured()) {
    const action = decision === 'approved' ? 'approve' : 'reject'
    return apiRequest(`/api/admin/resources/${submissionId}/${action}`, {
      method: 'PATCH',
      body: JSON.stringify(decision === 'rejected' ? { reason } : {}),
    })
  }
  return { id: submissionId, status: decision }
}

export async function fetchAdminUsers(params = {}) {
  if (isBackendConfigured()) {
    const qs = new URLSearchParams(params).toString()
    return apiRequest(`/api/admin/users${qs ? `?${qs}` : ''}`)
  }
  return null
}

export async function toggleAdminUserStatus(userId) {
  if (isBackendConfigured()) {
    return apiRequest(`/api/admin/users/${userId}/status`, { method: 'PATCH' })
  }
  return null
}
