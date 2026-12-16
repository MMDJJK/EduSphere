import mongoose from 'mongoose'

const resourceViewSchema = new mongoose.Schema(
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
    viewedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    collection: 'resourceviews',
    timestamps: false,
  }
)

resourceViewSchema.index({ userId: 1, viewedAt: -1 })
resourceViewSchema.index({ userId: 1, resourceId: 1 })

export const ResourceView = mongoose.model('ResourceView', resourceViewSchema)
