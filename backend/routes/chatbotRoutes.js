import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import {
  askStudyAssistant,
  deleteConversation,
  getConversationById,
  listConversations,
} from '../controllers/chatbotController.js'
import { requireAuth } from '../middleware/authMiddleware.js'

const router = Router()

const chatbotLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'AI Study Assistant rate limit reached. Please wait a few minutes.',
    errors: [],
  },
})

router.use(requireAuth)

router.get('/conversations', listConversations)
router.get('/conversations/:id', getConversationById)
router.delete('/conversations/:id', deleteConversation)
router.post('/ask', chatbotLimiter, askStudyAssistant)

export default router
