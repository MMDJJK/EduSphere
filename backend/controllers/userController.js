import { User } from '../models/User.js'
import { Resource } from '../models/Resource.js'
import { Bookmark } from '../models/Bookmark.js'
import { StudyTask } from '../models/StudyTask.js'
import { QuizAttempt } from '../models/QuizAttempt.js'
import { Notification } from '../models/Notification.js'
import { ResourceView } from '../models/ResourceView.js'
import { RefreshSession } from '../models/RefreshSession.js'
import { ApiError, asyncHandler, sendSuccess } from '../utils/ApiError.js'
import { runInTransaction } from '../utils/runTransaction.js'

export const getProfile = asyncHandler(async (req, res) => {
  return sendSuccess(res, {
    message: 'Profile retrieved.',
    data: { user: req.user },
  })
})

export const updateProfile = asyncHandler(async (req, res) => {
  const {
    fullName,
    collegeName,
    college,
    course,
    branch,
    academicYear,
    semester,
    profilePicture,
  } = req.body

  const updates = {}
  if (fullName !== undefined) updates.fullName = fullName
  if (collegeName !== undefined || college !== undefined) {
    updates.collegeName = collegeName || college
  }
  if (course !== undefined) updates.course = course
  if (branch !== undefined) updates.branch = branch
  if (academicYear !== undefined) updates.academicYear = academicYear
  if (semester !== undefined) updates.semester = semester
  if (profilePicture !== undefined) updates.profilePicture = profilePicture

  const updated = await User.findByIdAndUpdate(
    req.user._id,
    { $set: updates },
    { new: true, runValidators: true }
  )

  return sendSuccess(res, {
    message: 'Profile updated successfully.',
    data: { user: updated },
  })
})

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body

  const user = await User.findById(req.user._id).select('+password')
  const valid = await user.comparePassword(currentPassword)
  if (!valid) {
    throw new ApiError(400, 'Current password is incorrect.')
  }

  await runInTransaction(async (session) => {
    const opts = session ? { session } : {}
    user.password = newPassword
    await user.save(opts)
    await RefreshSession.updateMany(
      { userId: user._id, revokedAt: null },
      { $set: { revokedAt: new Date() } },
      opts
    )
  })

  return sendSuccess(res, {
    message: 'Password updated successfully.',
  })
})

export const getStudentDashboard = asyncHandler(async (req, res) => {
  const userId = req.user._id
  const sevenDaysAgo = new Date(Date.now() - 6 * 24 * 60 * 60 * 1000)

  const [
    totalApprovedResources,
    totalBookmarks,
    recentlyUploaded,
    recommended,
    completedTasks,
    pendingTasks,
    recentNotifications,
    recentViewDocs,
    taskAggregation,
    quizAggregation,
    quizSummaryAgg,
  ] = await Promise.all([
    Resource.countDocuments({ status: 'approved' }),
    Bookmark.countDocuments({ userId }),
    Resource.find({ status: 'approved' })
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('subject', 'subjectName subjectCode')
      .populate('uploadedBy', 'fullName role'),
    Resource.find({
      status: 'approved',
      $or: [{ branch: req.user.branch }, { semester: req.user.semester }],
    })
      .sort({ averageRating: -1, downloadCount: -1 })
      .limit(6)
      .populate('subject', 'subjectName subjectCode')
      .populate('uploadedBy', 'fullName role'),
    StudyTask.find({ userId, status: 'completed' })
      .sort({ completedAt: -1 })
      .limit(10)
      .populate('subject', 'subjectName subjectCode'),
    StudyTask.find({ userId, status: 'pending' })
      .sort({ dueDate: 1 })
      .limit(10)
      .populate('subject', 'subjectName subjectCode'),
    Notification.find({ userId }).sort({ createdAt: -1 }).limit(6),
    ResourceView.find({ userId })
      .sort({ viewedAt: -1 })
      .limit(8)
      .populate({
        path: 'resourceId',
        match: { status: 'approved' },
        populate: [
          { path: 'subject', select: 'subjectName subjectCode' },
          { path: 'uploadedBy', select: 'fullName' },
        ],
      }),
    StudyTask.aggregate([
      {
        $match: {
          userId,
          status: 'completed',
          completedAt: { $gte: sevenDaysAgo },
        },
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$completedAt' } },
          tasksCompleted: { $sum: 1 },
          minutesStudied: { $sum: '$durationMin' },
        },
      },
    ]),
    QuizAttempt.aggregate([
      {
        $match: {
          userId,
          attemptedAt: { $gte: sevenDaysAgo },
        },
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$attemptedAt' } },
          quizzesTaken: { $sum: 1 },
        },
      },
    ]),
    QuizAttempt.aggregate([
      { $match: { userId } },
      {
        $group: {
          _id: null,
          totalAttempts: { $sum: 1 },
          totalScore: { $sum: '$score' },
          totalQuestions: { $sum: '$totalQuestions' },
        },
      },
    ]),
  ])

  const recentlyViewed = recentViewDocs
    .map((entry) => entry.resourceId)
    .filter(Boolean)
    .slice(0, 6)

  const taskMap = new Map(taskAggregation.map((t) => [t._id, t]))
  const quizMap = new Map(quizAggregation.map((q) => [q._id, q]))
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

  const weeklyActivity = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(sevenDaysAgo.getTime() + i * 24 * 60 * 60 * 1000)
    const key = d.toISOString().slice(0, 10)
    const tStat = taskMap.get(key)
    const qStat = quizMap.get(key)
    return {
      date: key,
      day: dayNames[d.getDay()],
      tasks: tStat?.tasksCompleted || 0,
      hours: Number(((tStat?.minutesStudied || 0) / 60).toFixed(1)),
      quizzes: qStat?.quizzesTaken || 0,
    }
  })

  const quizPerf = quizSummaryAgg[0] || { totalAttempts: 0, totalScore: 0, totalQuestions: 0 }
  const averageQuizAccuracy = quizPerf.totalQuestions
    ? Number(((quizPerf.totalScore / quizPerf.totalQuestions) * 100).toFixed(1))
    : 0

  return sendSuccess(res, {
    message: 'Student dashboard loaded.',
    data: {
      profile: req.user,
      stats: {
        totalApprovedResources,
        totalBookmarks,
        completedTasksCount: completedTasks.length,
        pendingTasksCount: pendingTasks.length,
        totalQuizAttempts: quizPerf.totalAttempts,
        averageQuizAccuracy,
      },
      recentlyViewed,
      recentlyUploaded,
      recommended,
      completedTasks,
      pendingTasks,
      weeklyActivity,
      recentNotifications,
    },
  })
})
