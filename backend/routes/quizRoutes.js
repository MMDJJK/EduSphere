import { Router } from 'express'
import {
  createQuiz,
  deleteQuiz,
  getLeaderboard,
  getQuizById,
  getQuizHistory,
  listQuizzes,
  submitQuiz,
  toggleQuizPublish,
  updateQuiz,
} from '../controllers/quizController.js'
import { requireAuth } from '../middleware/authMiddleware.js'
import { requireAdmin } from '../middleware/adminMiddleware.js'

const router = Router()

router.use(requireAuth)

router.get('/', listQuizzes)
router.get('/history', getQuizHistory)
router.get('/leaderboard', getLeaderboard)
router.get('/:id', getQuizById)
router.post('/:id/submit', submitQuiz)

// Admin quiz management
router.post('/', requireAdmin, createQuiz)
router.put('/:id', requireAdmin, updateQuiz)
router.delete('/:id', requireAdmin, deleteQuiz)
router.patch('/:id/publish', requireAdmin, toggleQuizPublish)

export default router
