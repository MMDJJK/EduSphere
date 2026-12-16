import mongoose from 'mongoose'

const messageSubSchema = new mongoose.Schema(
  {
    role: {
      type: String,
      enum: ['user', 'assistant'],
      required: true,
    },
    content: {
      type: String,
      required: true,
      maxlength: 8000,
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
)

const chatConversationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    title: {
      type: String,
      default: 'New Study Session',
      trim: true,
      maxlength: 120,
    },
    messages: {
      type: [messageSubSchema],
      default: [],
      validate: [
        (val) => Array.isArray(val) && val.length <= 100,
        'Conversation exceeds maximum retention limit of 100 messages',
      ],
    },
  },
  {
    collection: 'chatconversations',
    timestamps: true,
  }
)

chatConversationSchema.index({ userId: 1, updatedAt: -1 })

export const ChatConversation = mongoose.model('ChatConversation', chatConversationSchema)
