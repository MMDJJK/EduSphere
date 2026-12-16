import { Router } from 'express'
import { deleteReview, updateReview } from '../controllers/reviewController.js'
import { requireAuth } from '../middleware/authMiddleware.js'
import { validateBody } from '../middleware/validationMiddleware.js'
import { reviewSchema } from '../validators/resourceValidator.js'

const router = Router()

router.use(requireAuth)

router.put('/:id', validateBody(reviewSchema.partial()), updateReview)
router.delete('/:id', deleteReview)

export default router
