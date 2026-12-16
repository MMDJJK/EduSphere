import { Router } from 'express'
import {
  addBookmark,
  createCollection,
  deleteCollection,
  getBookmarks,
  getCollectionResources,
  getCollections,
  moveBookmarkToCollection,
  removeBookmark,
  updateCollection,
} from '../controllers/bookmarkController.js'
import { requireAuth } from '../middleware/authMiddleware.js'

const router = Router()

router.use(requireAuth)

router.get('/', getBookmarks)
router.post('/collections', createCollection)
router.get('/collections', getCollections)
router.get('/collections/:collectionId', getCollectionResources)
router.put('/collections/:collectionId', updateCollection)
router.delete('/collections/:collectionId', deleteCollection)
router.put('/:resourceId/collection', moveBookmarkToCollection)
router.post('/:resourceId', addBookmark)
router.delete('/:resourceId', removeBookmark)

export default router
