import mongoose from 'mongoose'

const quizAttemptSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    quizId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Quiz',
      required: true,
    },
    answers: {
      type: [Number],
      default: [],
    },
    score: {
      type: Number,
      required: true,
      min: 0,
    },
    totalQuestions: {
      type: Number,
      required: true,
      min: 1,
    },
    attemptedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    collection: 'quizattempts',
    timestamps: false,
  }
)

quizAttemptSchema.index({ userId: 1, attemptedAt: -1 })
quizAttemptSchema.index({ quizId: 1 })

export const QuizAttempt = mongoose.model('QuizAttempt', quizAttemptSchema)
