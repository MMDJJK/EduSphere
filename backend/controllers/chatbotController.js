import { Resource } from '../models/Resource.js'
import { ChatConversation } from '../models/ChatConversation.js'
import { ApiError, asyncHandler, sendSuccess } from '../utils/ApiError.js'

export const listConversations = asyncHandler(async (req, res) => {
  const conversations = await ChatConversation.find({ userId: req.user._id })
    .sort({ updatedAt: -1 })
    .limit(30)
    .select('title createdAt updatedAt')

  return sendSuccess(res, {
    message: 'Conversations retrieved.',
    data: { conversations },
  })
})

export const getConversationById = asyncHandler(async (req, res) => {
  const conversation = await ChatConversation.findOne({
    _id: req.params.id,
    userId: req.user._id,
  })
  if (!conversation) {
    throw new ApiError(404, 'Conversation not found.')
  }

  return sendSuccess(res, {
    message: 'Conversation retrieved.',
    data: { conversation },
  })
})

export const deleteConversation = asyncHandler(async (req, res) => {
  const deleted = await ChatConversation.findOneAndDelete({
    _id: req.params.id,
    userId: req.user._id,
  })
  if (!deleted) {
    throw new ApiError(404, 'Conversation not found.')
  }

  return sendSuccess(res, { message: 'Conversation deleted.' })
})

export const askStudyAssistant = asyncHandler(async (req, res) => {
  const question = String(req.body?.prompt || req.body?.question || '').trim()
  const subject = String(req.body?.subject || '').trim()
  const mode = String(req.body?.mode || 'qa').trim()
  const resourceId = req.body?.resourceId || req.body?.resourceContext?.id || null
  const conversationId = req.body?.conversationId || null
  const history = Array.isArray(req.body?.history) ? req.body.history.slice(-6) : []

  if (!question || question.length < 2) {
    throw new ApiError(400, 'Please provide a study question or prompt.')
  }

  let resourceSummaryContext = ''
  if (resourceId && /^[0-9a-fA-F]{24}$/.test(String(resourceId))) {
    const resource = await Resource.findById(resourceId).populate('subject', 'subjectName')
    if (!resource) {
      throw new ApiError(404, 'Referenced resource not found.')
    }
    const isOwner = resource.uploadedBy.toString() === req.user._id.toString()
    if (resource.status !== 'approved' && !isOwner && req.user.role !== 'admin') {
      throw new ApiError(403, 'You do not have access to this resource.')
    }
    resourceSummaryContext = `Attached Resource Context:\nTitle: ${resource.title}\nSubject: ${
      resource.subject?.subjectName || ''
    }\nCategory: ${resource.category}\nDescription: ${resource.description}\nKeywords: ${(
      resource.keywords || []
    ).join(', ')}`
  }

  const apiKey = (process.env.GEMINI_API_KEY || '').trim()
  if (!apiKey) {
    throw new ApiError(
      503,
      'AI Study Assistant is not configured. Set GEMINI_API_KEY in backend/.env to enable Gemini responses.'
    )
  }

  const model = process.env.GEMINI_MODEL || 'gemini-2.0-flash'
  const systemInstruction = [
    'You are EduSphere Study Copilot, an accurate academic tutor for university students.',
    `Mode: ${mode}.`,
    subject ? `Subject focus: ${subject}.` : '',
    resourceSummaryContext,
    'Provide clear, structured educational explanations without fabricating citations.',
  ]
    .filter(Boolean)
    .join('\n\n')

  const contents = [
    ...history
      .filter((m) => m && m.content)
      .map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: String(m.content).slice(0, 8000) }],
      })),
    { role: 'user', parts: [{ text: question.slice(0, 8000) }] },
  ]

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`

  let response
  try {
    response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: systemInstruction }] },
        contents,
        generationConfig: {
          temperature: 0.4,
          maxOutputTokens: 1024,
        },
      }),
    })
  } catch {
    throw new ApiError(502, 'Unable to reach Gemini AI service. Please try again later.')
  }

  if (!response.ok) {
    throw new ApiError(502, `AI provider returned status ${response.status}.`)
  }

  const payload = await response.json()
  const reply =
    payload?.candidates?.[0]?.content?.parts
      ?.map((p) => p.text)
      .filter(Boolean)
      .join('\n') || ''

  if (!reply) {
    throw new ApiError(502, 'AI service returned an empty response.')
  }

  // Persist conversation history for authenticated student
  let conversation
  if (conversationId && /^[0-9a-fA-F]{24}$/.test(String(conversationId))) {
    conversation = await ChatConversation.findOne({
      _id: conversationId,
      userId: req.user._id,
    })
  }

  if (!conversation) {
    conversation = new ChatConversation({
      userId: req.user._id,
      title: question.slice(0, 80),
      messages: [],
    })
  }

  conversation.messages.push(
    { role: 'user', content: question.slice(0, 8000), timestamp: new Date() },
    { role: 'assistant', content: reply.slice(0, 8000), timestamp: new Date() }
  )
  // Enforce retention cap of 100 messages per conversation
  if (conversation.messages.length > 100) {
    conversation.messages = conversation.messages.slice(-100)
  }
  await conversation.save()

  return sendSuccess(res, {
    message: 'AI response generated.',
    data: {
      reply,
      model,
      conversationId: conversation._id,
    },
  })
})
