import mongoose from 'mongoose'

const refreshSessionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    tokenHash: {
      type: String,
      required: true,
      unique: true,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
    revokedAt: {
      type: Date,
      default: null,
    },
    lastUsedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    collection: 'refreshsessions',
    timestamps: { createdAt: true, updatedAt: false },
  }
)

refreshSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 })
refreshSessionSchema.index({ userId: 1, revokedAt: 1 })

export const RefreshSession = mongoose.model('RefreshSession', refreshSessionSchema)
