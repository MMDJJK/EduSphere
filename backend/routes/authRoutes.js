import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import {
  forgotPassword,
  getCurrentSession,
  login,
  logout,
  refreshSession,
  register,
  resendOtp,
  resetPassword,
  verifyEmail,
} from '../controllers/authController.js'
import { requireAuth } from '../middleware/authMiddleware.js'
import { validateBody } from '../middleware/validationMiddleware.js'
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resendOtpSchema,
  resetPasswordSchema,
  verifyEmailSchema,
} from '../validators/authValidator.js'

const router = Router()

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many authentication requests. Please try again in 15 minutes.',
    errors: [],
  },
})

const otpLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many OTP requests. Please wait before trying again.',
    errors: [],
  },
})

router.post('/register', authLimiter, validateBody(registerSchema), register)
router.post('/verify-email', otpLimiter, validateBody(verifyEmailSchema), verifyEmail)
router.post('/verify-otp', otpLimiter, validateBody(verifyEmailSchema), verifyEmail)
router.post('/resend-otp', otpLimiter, validateBody(resendOtpSchema), resendOtp)
router.post('/login', authLimiter, validateBody(loginSchema), login)
router.post('/refresh-token', refreshSession)
router.post('/logout', logout)
router.get('/session', requireAuth, getCurrentSession)
router.get('/me', requireAuth, getCurrentSession)
router.post('/forgot-password', otpLimiter, validateBody(forgotPasswordSchema), forgotPassword)
router.post('/reset-password', otpLimiter, validateBody(resetPasswordSchema), resetPassword)

export default router
