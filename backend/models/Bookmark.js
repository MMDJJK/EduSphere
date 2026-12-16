import mongoose from 'mongoose'

const bookmarkSchema = new mongoose.Schema(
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
    collectionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Collection',
      default: null,
    },
  },
  {
    collection: 'bookmarks',
    timestamps: { createdAt: true, updatedAt: false },
  }
)

bookmarkSchema.index({ userId: 1, resourceId: 1 }, { unique: true })
bookmarkSchema.index({ userId: 1, collectionId: 1 })

export const Bookmark = mongoose.model('Bookmark', bookmarkSchema)
