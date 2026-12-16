import mongoose from 'mongoose'

const collectionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    collectionName: {
      type: String,
      required: [true, 'Collection name is required'],
      trim: true,
      maxlength: 80,
    },
    description: {
      type: String,
      default: '',
      trim: true,
      maxlength: 300,
    },
  },
  {
    collection: 'collections',
    timestamps: true,
  }
)

collectionSchema.index({ userId: 1, collectionName: 1 }, { unique: true })

export const Collection = mongoose.model('Collection', collectionSchema)
