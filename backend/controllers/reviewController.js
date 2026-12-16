import mongoose from 'mongoose'
import { Review } from '../models/Review.js'
import { Resource } from '../models/Resource.js'
import { ApiError, asyncHandler, sendSuccess } from '../utils/ApiError.js'
import { runInTransaction } from '../utils/runTransaction.js'

async function recalculateResourceRating(resourceId, session = null) {
  const agg = Review.aggregate([
    { $match: { resourceId: new mongoose.Types.ObjectId(resourceId) } },
    {
      $group: {
        _id: '$resourceId',
        averageRating: { $avg: '$rating' },
        totalRatings: { $sum: 1 },
      },
    },
  ])
  if (session) agg.session(session)

  const stats = await agg
  const avg = stats[0] ? Number(stats[0].averageRating.toFixed(1)) : 0
  const total = stats[0] ? stats[0].totalRatings : 0

  await Resource.findByIdAndUpdate(
    resourceId,
    { averageRating: avg, totalRatings: total },
    session ? { session } : {}
  )
}

export const createReview = asyncHandler(async (req, res) => {
  const resourceId = req.params.id
  const resource = await Resource.findOne({ _id: resourceId, status: 'approved' })
  if (!resource) {
    throw new ApiError(404, 'Approved resource not found.')
  }

  const existing = await Review.findOne({ userId: req.user._id, resourceId })
  if (existing) {
    throw new ApiError(409, 'You have already reviewed this resource.')
  }

  const review = await runInTransaction(async (session) => {
    const opts = session ? { session } : {}
    const [created] = await Review.create(
      [
        {
          userId: req.user._id,
          resourceId,
          rating: req.body.rating,
          comment: req.body.comment,
        },
      ],
      opts
    )
    await recalculateResourceRating(resourceId, session)
    return created
  })

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Review submitted successfully.',
    data: { review },
  })
})

export const getResourceReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({ resourceId: req.params.id })
    .sort({ createdAt: -1 })
    .populate('userId', 'fullName branch')

  return sendSuccess(res, {
    message: 'Reviews retrieved.',
    data: { reviews },
  })
})

export const updateReview = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id)
  if (!review) {
    throw new ApiError(404, 'Review not found.')
  }

  if (review.userId.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'You can only edit your own review.')
  }

  await runInTransaction(async (session) => {
    const opts = session ? { session } : {}
    if (req.body.rating !== undefined) review.rating = req.body.rating
    if (req.body.comment !== undefined) review.comment = req.body.comment
    await review.save(opts)
    await recalculateResourceRating(review.resourceId, session)
  })

  return sendSuccess(res, {
    message: 'Review updated.',
    data: { review },
  })
})

export const deleteReview = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id)
  if (!review) {
    throw new ApiError(404, 'Review not found.')
  }

  const isOwner = review.userId.toString() === req.user._id.toString()
  if (!isOwner && req.user.role !== 'admin') {
    throw new ApiError(403, 'You are not authorized to delete this review.')
  }

  const resourceId = review.resourceId
  await runInTransaction(async (session) => {
    const opts = session ? { session } : {}
    await Review.deleteOne({ _id: review._id }, opts)
    await recalculateResourceRating(resourceId, session)
  })

  return sendSuccess(res, { message: 'Review deleted.' })
})
