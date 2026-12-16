import mongoose from 'mongoose'

const questionSubSchema = new mongoose.Schema(
  {
    questionText: { type: String, required: true, trim: true },
    options: {
      type: [String],
      required: true,
      validate: [(val) => Array.isArray(val) && val.length >= 2, 'At least 2 options are required'],
    },
    correctAnswer: {
      type: Number,
      required: true,
      min: 0,
    },
    explanation: {
      type: String,
      default: '',
      trim: true,
    },
    difficulty: {
      type: String,
      enum: ['easy', 'medium', 'hard'],
      default: 'medium',
      lowercase: true,
    },
  },
  { _id: true }
)

const quizSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Quiz title is required'],
      trim: true,
    },
    subject: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
      required: [true, 'Subject reference is required'],
    },
    topic: {
      type: String,
      default: 'General',
      trim: true,
    },
    description: {
      type: String,
      default: '',
      trim: true,
    },
    questions: {
      type: [questionSubSchema],
      validate: [(val) => Array.isArray(val) && val.length > 0, 'Quiz must contain at least one question'],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    isPublished: {
      type: Boolean,
      default: true,
    },
  },
  {
    collection: 'quizzes',
    timestamps: true,
  }
)

quizSchema.index({ subject: 1, isPublished: 1 })

/**
 * Maps an internal Quiz document into a safe public object
 * that never exposes correctAnswer or explanation prior to submission.
 */
quizSchema.methods.toPublicQuiz = function toPublicQuiz() {
  return {
    _id: this._id,
    title: this.title,
    subject: this.subject,
    topic: this.topic,
    description: this.description,
    isPublished: this.isPublished,
    createdAt: this.createdAt,
    questions: (this.questions || []).map((q) => ({
      _id: q._id,
      questionText: q.questionText,
      options: q.options,
      difficulty: q.difficulty,
    })),
  }
}

export const Quiz = mongoose.model('Quiz', quizSchema)
