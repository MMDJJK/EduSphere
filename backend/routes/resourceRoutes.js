import { Router } from 'express'
import {
  createResource,
  deleteResource,
  downloadResource,
  getResourceById,
  getResourcesByCategory,
  getResourcesBySubject,
  listResources,
  searchResources,
  updateResource,
} from '../controllers/resourceController.js'
import { createReview, getResourceReviews } from '../controllers/reviewController.js'
import { requireAuth } from '../middleware/authMiddleware.js'
import { uploadDocument } from '../middleware/uploadMiddleware.js'
import { validateBody } from '../middleware/validationMiddleware.js'
import {
  resourceCreateSchema,
  resourceUpdateSchema,
  reviewSchema,
} from '../validators/resourceValidator.js'

const router = Router()

router.use(requireAuth)

router.get('/', listResources)
router.get('/search', searchResources)
router.get('/category/:category', getResourcesByCategory)
router.get('/subject/:subjectId', getResourcesBySubject)
router.get('/:id', getResourceById)
router.post(
  '/',
  uploadDocument.single('file'),
  validateBody(resourceCreateSchema),
  createResource
)
router.put('/:id', validateBody(resourceUpdateSchema), updateResource)
router.delete('/:id', deleteResource)
router.post('/:id/download', downloadResource)

// Reviews nested under resource
router.get('/:id/reviews', getResourceReviews)
router.post('/:id/reviews', validateBody(reviewSchema), createReview)

export default router
