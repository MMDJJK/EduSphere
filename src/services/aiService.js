import { getAccessToken, isBackendConfigured } from './apiClient'

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/$/, '')
const AI_ENDPOINT =
  (import.meta.env.VITE_AI_API_ENDPOINT || '').trim() ||
  (API_BASE_URL ? `${API_BASE_URL}/api/chatbot/ask` : '')

export function getAiIntegrationStatus() {
  return {
    configured: Boolean(AI_ENDPOINT),
    endpoint: AI_ENDPOINT || '/api/chatbot/ask (via VITE_AI_API_ENDPOINT or VITE_API_BASE_URL)',
    backendConfigured: isBackendConfigured(),
  }
}

/**
 * Sends a student study query to the configured backend AI endpoint (/api/chatbot/ask).
 * Never fabricates fake AI responses when no live AI backend is connected.
 */
export async function sendAiStudyPrompt({ prompt, subject, mode, resourceContext, history = [] }) {
  const requestPayload = {
    mode,
    subject,
    prompt,
    resourceId: resourceContext?.id || null,
    resourceContext: resourceContext
      ? { id: resourceContext.id, title: resourceContext.title, subject: resourceContext.subject }
      : null,
    history: history.slice(-6).map((m) => ({ role: m.role, content: m.content })),
  }

  if (!AI_ENDPOINT) {
    return {
      status: 'unconfigured',
      endpoint: '/api/chatbot/ask',
      requestPayload,
      message:
        'No live AI backend endpoint is configured yet. Set VITE_AI_API_ENDPOINT or VITE_API_BASE_URL in your .env file to connect the EduSphere backend (/api/chatbot/ask).',
    }
  }

  const token = getAccessToken()
  const response = await fetch(AI_ENDPOINT, {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(requestPayload),
  })

  const payload = await response.json().catch(() => null)
  if (!response.ok) {
    throw new Error(payload?.message || `AI service returned status ${response.status}`)
  }

  const data = payload?.data || payload || {}
  return {
    status: 'connected',
    reply: data.reply || data.answer || data.content || '',
    citations: data.citations || [],
    model: data.model || 'EduSphere Gemini Backend',
  }
}
