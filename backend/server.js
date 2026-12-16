import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import cookieParser from 'cookie-parser'
import rateLimit from 'express-rate-limit'

import { connectDatabase } from './config/database.js'
import { sanitizeInput } from './middleware/validationMiddleware.js'
import { errorHandler, notFoundHandler } from './middleware/errorMiddleware.js'
import { requireAuth } from './middleware/authMiddleware.js'
import { getStudentDashboard } from './controllers/userController.js'
import { listAnnouncements, listSubjects } from './controllers/adminController.js'
import { sendSuccess } from './utils/ApiError.js'

import authRoutes from './routes/authRoutes.js'
import userRoutes from './routes/userRoutes.js'
import resourceRoutes from './routes/resourceRoutes.js'
import bookmarkRoutes from './routes/bookmarkRoutes.js'
import adminRoutes from './routes/adminRoutes.js'
import studyPlannerRoutes from './routes/studyPlannerRoutes.js'
import quizRoutes from './routes/quizRoutes.js'
import notificationRoutes from './routes/notificationRoutes.js'
import reviewRoutes from './routes/reviewRoutes.js'
import chatbotRoutes from './routes/chatbotRoutes.js'

const app = express()

// Security HTTP headers
app.use(helmet())

// CORS configuration for Vite frontend
const allowedOrigins = (process.env.FRONTEND_URL || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean)

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true)
      }
      return callback(new Error(`Origin ${origin} not allowed by CORS`))
    },
    credentials: true,
  })
)

// Global API rate limit
app.use(
  '/api',
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false,
  })
)

app.use(express.json({ limit: '1mb' }))
app.use(express.urlencoded({ extended: true, limit: '1mb' }))
app.use(cookieParser())
app.use(sanitizeInput)

// Health check
app.get('/api/health', (_req, res) =>
  sendSuccess(res, {
    message: 'EduSphere API is healthy.',
    data: {
      environment: process.env.NODE_ENV || 'development',
      timestamp: new Date().toISOString(),
    },
  })
)

// Public contact / feedback endpoint
app.post('/api/feedback', (req, res) => {
  const { name, email, topic, message } = req.body || {}
  if (!name || !email || !message) {
    return res.status(400).json({
      success: false,
      message: 'Name, email, and feedback message are required.',
      errors: [],
    })
  }
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Feedback received.',
    data: {
      received: true,
      topic: topic || 'General',
      ticketId: `EDU-${Math.floor(1000 + Math.random() * 9000)}`,
    },
  })
})

// API routes
app.use('/api/auth', authRoutes)
app.use('/api/user', userRoutes)
app.get('/api/dashboard', requireAuth, getStudentDashboard)
app.get('/api/subjects', requireAuth, listSubjects)
app.get('/api/announcements', requireAuth, listAnnouncements)
app.use('/api/resources', resourceRoutes)
app.use('/api/bookmarks', bookmarkRoutes)
app.use('/api/admin', adminRoutes)
app.use('/api/study-planner', studyPlannerRoutes)
app.use('/api/quizzes', quizRoutes)
app.use('/api/notifications', notificationRoutes)
app.use('/api/reviews', reviewRoutes)
app.use('/api/chatbot', chatbotRoutes)

// Error handling
app.use(notFoundHandler)
app.use(errorHandler)

const PORT = Number(process.env.PORT || 5000)

const isDirectExecution =
  process.argv[1] &&
  import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/'))

if (process.env.NODE_ENV !== 'test' && isDirectExecution) {
  connectDatabase()
    .then(() => {
      app.listen(PORT, () => {
        console.log(`EduSphere Backend listening on http://localhost:${PORT}`)
      })
    })
    .catch((err) => {
      console.error('MongoDB connection failed:', err.message)
      process.exit(1)
    })
}

export default app
