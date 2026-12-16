import { apiRequest, isBackendConfigured } from './apiClient'

export async function fetchPlannerTasks() {
  if (isBackendConfigured()) {
    const res = await apiRequest('/api/study-planner/tasks')
    return res.tasks || []
  }
  return null
}

export async function syncPlannerTask(task) {
  if (isBackendConfigured()) {
    const res = await apiRequest('/api/study-planner/tasks', {
      method: 'POST',
      body: JSON.stringify(task),
    })
    return res.task
  }
  return task
}

export async function togglePlannerTaskComplete(taskId) {
  if (isBackendConfigured()) {
    return apiRequest(`/api/study-planner/tasks/${taskId}/complete`, { method: 'PATCH' })
  }
  return null
}

export async function submitQuizAttempt(quizId, answers) {
  if (isBackendConfigured()) {
    return apiRequest(`/api/quizzes/${quizId}/submit`, {
      method: 'POST',
      body: JSON.stringify({ answers }),
    })
  }
  return null
}

export async function submitContactFeedback(payload) {
  if (isBackendConfigured()) {
    return apiRequest('/api/feedback', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  }
  await new Promise((r) => setTimeout(r, 400))
  return { received: true, ticketId: `EDU-${Math.floor(1000 + Math.random() * 9000)}` }
}
