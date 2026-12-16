import { Router } from 'express'
import {
  adminDeleteResource,
  adminUploadResource,
  approveResource,
  broadcastAnnouncement,
  createSubject,
  deleteSubject,
  getAdminDashboard,
  getPendingResources,
  listAnnouncements,
  listSubjects,
  listUsers,
  rejectResource,
  toggleAnnouncementPublish,
  toggleUserStatus,
  updateSubject,
} from '../controllers/adminController.js'
import { requireAuth } from '../middleware/authMiddleware.js'
import { requireAdmin } from '../middleware/adminMiddleware.js'
import { uploadDocument } from '../middleware/uploadMiddleware.js'
import { validateBody } from '../middleware/validationMiddleware.js'
import { resourceCreateSchema } from '../validators/resourceValidator.js'

const router = Router()

router.use(requireAuth, requireAdmin)

router.get('/dashboard', getAdminDashboard)
router.get('/overview', getAdminDashboard)
router.get('/users', listUsers)
router.patch('/users/:id/status', toggleUserStatus)

router.get('/resources/pending', getPendingResources)
router.patch('/resources/:id/approve', approveResource)
router.patch('/resources/:id/reject', rejectResource)
router.delete('/resources/:id', adminDeleteResource)
router.post(
  '/resources',
  uploadDocument.single('file'),
  validateBody(resourceCreateSchema),
  adminUploadResource
)

router.get('/subjects', listSubjects)
router.post('/subjects', createSubject)
router.put('/subjects/:id', updateSubject)
router.delete('/subjects/:id', deleteSubject)

router.get('/announcements', listAnnouncements)
router.post('/announcements', broadcastAnnouncement)
router.patch('/announcements/:id/publish', toggleAnnouncementPublish)

export default router
