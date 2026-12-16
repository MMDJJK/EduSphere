import { Bookmark } from '../models/Bookmark.js'
import { Collection } from '../models/Collection.js'
import { Resource } from '../models/Resource.js'
import { ApiError, asyncHandler, sendSuccess } from '../utils/ApiError.js'
import { runInTransaction } from '../utils/runTransaction.js'

export const addBookmark = asyncHandler(async (req, res) => {
  const { resourceId } = req.params
  const resource = await Resource.findOne({ _id: resourceId, status: 'approved' })
  if (!resource) {
    throw new ApiError(404, 'Approved resource not found.')
  }

  if (req.body?.collectionId) {
    const col = await Collection.findOne({
      _id: req.body.collectionId,
      userId: req.user._id,
    })
    if (!col) throw new ApiError(404, 'Target collection not found.')
  }

  const existing = await Bookmark.findOne({ userId: req.user._id, resourceId })
  if (existing) {
    return sendSuccess(res, {
      message: 'Resource is already bookmarked.',
      data: { bookmark: existing },
    })
  }

  const bookmark = await Bookmark.create({
    userId: req.user._id,
    resourceId,
    collectionId: req.body?.collectionId || null,
  })

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Resource bookmarked successfully.',
    data: { bookmark },
  })
})

export const removeBookmark = asyncHandler(async (req, res) => {
  const { resourceId } = req.params
  const deleted = await Bookmark.findOneAndDelete({
    userId: req.user._id,
    resourceId,
  })
  if (!deleted) {
    throw new ApiError(404, 'Bookmark not found.')
  }

  return sendSuccess(res, { message: 'Bookmark removed successfully.' })
})

export const getBookmarks = asyncHandler(async (req, res) => {
  const bookmarks = await Bookmark.find({ userId: req.user._id })
    .sort({ createdAt: -1 })
    .populate({
      path: 'resourceId',
      match: { status: 'approved' },
      populate: [
        { path: 'subject', select: 'subjectName subjectCode' },
        { path: 'uploadedBy', select: 'fullName role' },
      ],
    })
    .populate('collectionId', 'collectionName')

  const validBookmarks = bookmarks.filter((b) => Boolean(b.resourceId))

  return sendSuccess(res, {
    message: 'Bookmarks retrieved.',
    data: { bookmarks: validBookmarks },
  })
})

export const createCollection = asyncHandler(async (req, res) => {
  const collectionName = String(req.body?.collectionName || '').trim()
  const description = String(req.body?.description || '').trim()

  if (!collectionName) {
    throw new ApiError(400, 'Collection name is required.')
  }

  const collection = await Collection.create({
    userId: req.user._id,
    collectionName,
    description,
  })

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Bookmark collection created.',
    data: { collection },
  })
})

export const getCollections = asyncHandler(async (req, res) => {
  const collections = await Collection.find({ userId: req.user._id }).sort({ createdAt: 1 })
  return sendSuccess(res, {
    message: 'Collections retrieved.',
    data: { collections },
  })
})

export const updateCollection = asyncHandler(async (req, res) => {
  const collection = await Collection.findOne({
    _id: req.params.collectionId,
    userId: req.user._id,
  })
  if (!collection) {
    throw new ApiError(404, 'Collection not found.')
  }

  if (req.body?.collectionName !== undefined) {
    const clean = String(req.body.collectionName).trim()
    if (!clean) throw new ApiError(400, 'Collection name cannot be empty.')
    collection.collectionName = clean
  }
  if (req.body?.description !== undefined) {
    collection.description = String(req.body.description).trim()
  }

  await collection.save()
  return sendSuccess(res, {
    message: 'Collection updated.',
    data: { collection },
  })
})

export const deleteCollection = asyncHandler(async (req, res) => {
  const collection = await Collection.findOne({
    _id: req.params.collectionId,
    userId: req.user._id,
  })
  if (!collection) {
    throw new ApiError(404, 'Collection not found.')
  }

  await runInTransaction(async (session) => {
    const opts = session ? { session } : {}
    // Keep bookmarks intact while unlinking the deleted collection
    await Bookmark.updateMany(
      { userId: req.user._id, collectionId: collection._id },
      { $set: { collectionId: null } },
      opts
    )
    await Collection.deleteOne({ _id: collection._id }, opts)
  })

  return sendSuccess(res, {
    message: 'Collection deleted and bookmarks moved to Uncategorized.',
  })
})

export const moveBookmarkToCollection = asyncHandler(async (req, res) => {
  const { resourceId } = req.params
  const { collectionId = null } = req.body

  if (collectionId) {
    const col = await Collection.findOne({ _id: collectionId, userId: req.user._id })
    if (!col) {
      throw new ApiError(404, 'Target collection not found.')
    }
  }

  const bookmark = await Bookmark.findOneAndUpdate(
    { userId: req.user._id, resourceId },
    { $set: { collectionId } },
    { new: true }
  )

  if (!bookmark) {
    throw new ApiError(404, 'Bookmark not found for this resource.')
  }

  return sendSuccess(res, {
    message: 'Bookmark collection updated.',
    data: { bookmark },
  })
})

export const getCollectionResources = asyncHandler(async (req, res) => {
  const collection = await Collection.findOne({
    _id: req.params.collectionId,
    userId: req.user._id,
  })
  if (!collection) {
    throw new ApiError(404, 'Collection not found.')
  }

  const bookmarks = await Bookmark.find({
    userId: req.user._id,
    collectionId: collection._id,
  }).populate({
    path: 'resourceId',
    match: { status: 'approved' },
    populate: [
      { path: 'subject', select: 'subjectName subjectCode' },
      { path: 'uploadedBy', select: 'fullName role' },
    ],
  })

  return sendSuccess(res, {
    message: 'Collection resources retrieved.',
    data: {
      collection,
      resources: bookmarks.map((b) => b.resourceId).filter(Boolean),
    },
  })
})
