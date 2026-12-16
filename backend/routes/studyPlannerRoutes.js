import { Router } from 'express'
import {
  completeTask,
  createTask,
  deleteTask,
  getTasks,
  getWeeklySchedule,
  updateTask,
} from '../controllers/studyPlannerController.js'
import { requireAuth } from '../middleware/authMiddleware.js'
import { validateBody } from '../middleware/validationMiddleware.js'
import { studyTaskSchema } from '../validators/userValidator.js'

const router = Router()

router.use(requireAuth)

router.get('/weekly', getWeeklySchedule)
router.get('/tasks', getTasks)
router.post('/tasks', validateBody(studyTaskSchema), createTask)
router.put('/tasks/:id', validateBody(studyTaskSchema.partial()), updateTask)
router.patch('/tasks/:id/complete', completeTask)
router.delete('/tasks/:id', deleteTask)

export default router
