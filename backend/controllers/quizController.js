import mongoose from 'mongoose'
import { Quiz } from '../models/Quiz.js'
import { QuizAttempt } from '../models/QuizAttempt.js'
import { Subject } from '../models/Subject.js'
import { ApiError, asyncHandler, sendSuccess } from '../utils/ApiError.js'

async function resolveSubjectId(subjectInput) {
  const val = String(subjectInput || '').trim()
  if (mongoose.Types.ObjectId.isValid(val)) {
    const found = await Subject.findById(val)
    if (!found) throw new ApiError(404, 'Subject not found.')
    return found._id
  }
  const escaped = val.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const foundByName = await Subject.findOne({
    $or: [
      { subjectName: new RegExp(`^${escaped}$`, 'i') },
      { subjectCode: val.toUpperCase() },
    ],
  })
  if (!foundByName) {
    throw new ApiError(400, `Subject "${val}" not found.`)
  }
  return foundByName._id
}

export const listQuizzes = asyncHandler(async (req, res) => {
  const { subject } = req.query
  const filter = req.user.role === 'admin' ? {} : { isPublished: true }
  if (subject && subject !== 'All') {
    filter.subject = await resolveSubjectId(subject)
  }

  const quizzes = await Quiz.find(filter)
    .populate('subject', 'subjectName subjectCode')
    .sort({ createdAt: -1 })

  const payload =
    req.user.role === 'admin' ? quizzes : quizzes.map((q) => q.toPublicQuiz())

  return sendSuccess(res, {
    message: 'Quizzes retrieved.',
    data: { quizzes: payload },
  })
})

export const getQuizById = asyncHandler(async (req, res) => {
  const quiz = await Quiz.findById(req.params.id).populate(
    'subject',
    'subjectName subjectCode'
  )
  if (!quiz) {
    throw new ApiError(404, 'Quiz not found.')
  }
  if (!quiz.isPublished && req.user.role !== 'admin') {
    throw new ApiError(403, 'This quiz is not currently published.')
  }

  return sendSuccess(res, {
    message: 'Quiz loaded.',
    data: {
      quiz: req.user.role === 'admin' ? quiz : quiz.toPublicQuiz(),
    },
  })
})

export const submitQuiz = asyncHandler(async (req, res) => {
  const quiz = await Quiz.findById(req.params.id)
  if (!quiz || (!quiz.isPublished && req.user.role !== 'admin')) {
    throw new ApiError(404, 'Published quiz not found.')
  }

  const rawAnswers = req.body?.answers
  let score = 0
  const numericAnswers = []
  const solutions = []

  quiz.questions.forEach((q, idx) => {
    let selectedOption = -1
    if (Array.isArray(rawAnswers)) {
      const val = rawAnswers[idx]
      selectedOption = Number.isInteger(Number(val)) ? Number(val) : -1
    } else if (rawAnswers && typeof rawAnswers === 'object') {
      const val = rawAnswers[q._id.toString()]
      selectedOption = Number.isInteger(Number(val)) ? Number(val) : -1
    }

    const isCorrect = selectedOption === q.correctAnswer
    if (isCorrect) score += 1

    numericAnswers.push(selectedOption)
    solutions.push({
      questionId: q._id,
      questionText: q.questionText,
      selectedOption,
      correctAnswer: q.correctAnswer,
      isCorrect,
      explanation: q.explanation,
      difficulty: q.difficulty,
    })
  })

  const attempt = await QuizAttempt.create({
    userId: req.user._id,
    quizId: quiz._id,
    answers: numericAnswers,
    score,
    totalQuestions: quiz.questions.length,
  })

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Quiz submitted and graded.',
    data: {
      attemptId: attempt._id,
      score,
      totalQuestions: quiz.questions.length,
      percentage: Math.round((score / quiz.questions.length) * 100),
      solutions,
    },
  })
})

export const getQuizHistory = asyncHandler(async (req, res) => {
  const attempts = await QuizAttempt.find({ userId: req.user._id })
    .sort({ attemptedAt: -1 })
    .limit(30)
    .populate({
      path: 'quizId',
      select: 'title subject topic',
      populate: { path: 'subject', select: 'subjectName subjectCode' },
    })

  return sendSuccess(res, {
    message: 'Quiz attempt history retrieved.',
    data: { attempts },
  })
})

export const getLeaderboard = asyncHandler(async (_req, res) => {
  const rows = await QuizAttempt.aggregate([
    {
      $group: {
        _id: '$userId',
        totalScore: { $sum: '$score' },
        totalQuestions: { $sum: '$totalQuestions' },
        attemptsCount: { $sum: 1 },
      },
    },
    {
      $addFields: {
        accuracy: {
          $cond: [
            { $gt: ['$totalQuestions', 0] },
            {
              $round: [
                { $multiply: [{ $divide: ['$totalScore', '$totalQuestions'] }, 100] },
                1,
              ],
            },
            0,
          ],
        },
      },
    },
    { $sort: { totalScore: -1, accuracy: -1 } },
    { $limit: 15 },
    {
      $lookup: {
        from: 'users',
        localField: '_id',
        foreignField: '_id',
        as: 'user',
      },
    },
    { $unwind: '$user' },
    { $match: { 'user.isActive': true } },
  ])

  const leaderboard = rows.map((row, idx) => {
    const parts = String(row.user.fullName || 'Student').trim().split(/\s+/)
    const displayName = parts.length > 1 ? `${parts[0]} ${parts[1][0]}.` : parts[0]
    return {
      rank: idx + 1,
      displayName,
      branch: row.user.branch,
      totalScore: row.totalScore,
      attemptsCount: row.attemptsCount,
      accuracy: row.accuracy,
    }
  })

  return sendSuccess(res, {
    message: 'Leaderboard retrieved.',
    data: { leaderboard },
  })
})

// Admin quiz management
export const createQuiz = asyncHandler(async (req, res) => {
  const subjectId = await resolveSubjectId(req.body.subject)
  const quiz = await Quiz.create({
    ...req.body,
    subject: subjectId,
    createdBy: req.user._id,
  })
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Quiz created successfully.',
    data: { quiz },
  })
})

export const updateQuiz = asyncHandler(async (req, res) => {
  const payload = { ...req.body }
  if (payload.subject !== undefined) {
    payload.subject = await resolveSubjectId(payload.subject)
  }

  const quiz = await Quiz.findByIdAndUpdate(req.params.id, payload, {
    new: true,
    runValidators: true,
  })
  if (!quiz) throw new ApiError(404, 'Quiz not found.')
  return sendSuccess(res, { message: 'Quiz updated.', data: { quiz } })
})

export const deleteQuiz = asyncHandler(async (req, res) => {
  const quiz = await Quiz.findByIdAndDelete(req.params.id)
  if (!quiz) throw new ApiError(404, 'Quiz not found.')
  await QuizAttempt.deleteMany({ quizId: quiz._id })
  return sendSuccess(res, { message: 'Quiz deleted.' })
})

export const toggleQuizPublish = asyncHandler(async (req, res) => {
  const quiz = await Quiz.findById(req.params.id)
  if (!quiz) throw new ApiError(404, 'Quiz not found.')
  quiz.isPublished =
    req.body?.isPublished !== undefined ? Boolean(req.body.isPublished) : !quiz.isPublished
  await quiz.save()
  return sendSuccess(res, {
    message: `Quiz ${quiz.isPublished ? 'published' : 'unpublished'}.`,
    data: { quiz },
  })
})
