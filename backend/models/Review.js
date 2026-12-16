import mongoose from 'mongoose'

const reviewSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    resourceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Resource',
      required: true,
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    comment: {
      type: String,
      default: '',
      trim: true,
      maxlength: 1000,
    },
  },
  {
    collection: 'reviews',
    timestamps: true,
  }
)

reviewSchema.index({ userId: 1, resourceId: 1 }, { unique: true })
reviewSchema.index({ resourceId: 1, createdAt: -1 })

export const Review = mongoose.model('Review', reviewSchema)
