import { Router } from 'express'
import {
  changePassword,
  getProfile,
  getStudentDashboard,
  updateProfile,
} from '../controllers/userController.js'
import { requireAuth } from '../middleware/authMiddleware.js'
import { validateBody } from '../middleware/validationMiddleware.js'
import { changePasswordSchema, updateProfileSchema } from '../validators/userValidator.js'

const router = Router()

router.use(requireAuth)

router.get('/profile', getProfile)
router.put('/profile', validateBody(updateProfileSchema), updateProfile)
router.patch('/profile', validateBody(updateProfileSchema), updateProfile)
router.put('/change-password', validateBody(changePasswordSchema), changePassword)
router.post('/change-password', validateBody(changePasswordSchema), changePassword)
router.get('/dashboard', getStudentDashboard)

export default router
