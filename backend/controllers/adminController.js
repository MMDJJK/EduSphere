import { User } from '../models/User.js'
import { Resource } from '../models/Resource.js'
import { Subject } from '../models/Subject.js'
import { QuizAttempt } from '../models/QuizAttempt.js'
import { Notification } from '../models/Notification.js'
import { Announcement } from '../models/Announcement.js'
import { ApiError, asyncHandler, sendSuccess } from '../utils/ApiError.js'
import { parseSemesterNumber } from '../utils/parsers.js'
import { runInTransaction } from '../utils/runTransaction.js'
import { createResource, deleteResource } from './resourceController.js'

export const getAdminDashboard = asyncHandler(async (_req, res) => {
  const [
    userStatsAgg,
    resourceStatsAgg,
    totalQuizAttempts,
    recentResources,
    recentUsers,
  ] = await Promise.all([
    User.aggregate([
      { $match: { role: 'student' } },
      {
        $group: {
          _id: null,
          totalStudents: { $sum: 1 },
          verifiedStudents: {
            $sum: { $cond: [{ $eq: ['$isEmailVerified', true] }, 1, 0] },
          },
        },
      },
    ]),
    Resource.aggregate([
      {
        $group: {
          _id: null,
          totalResources: { $sum: 1 },
          pendingResources: {
            $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] },
          },
          approvedResources: {
            $sum: { $cond: [{ $eq: ['$status', 'approved'] }, 1, 0] },
          },
          rejectedResources: {
            $sum: { $cond: [{ $eq: ['$status', 'rejected'] }, 1, 0] },
          },
          totalDownloads: { $sum: '$downloadCount' },
        },
      },
    ]),
    QuizAttempt.countDocuments(),
    Resource.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('uploadedBy', 'fullName role'),
    User.find({ role: 'student' })
      .sort({ createdAt: -1 })
      .limit(5)
      .select('fullName email branch academicYear isEmailVerified createdAt'),
  ])

  const uStats = userStatsAgg[0] || { totalStudents: 0, verifiedStudents: 0 }
  const rStats = resourceStatsAgg[0] || {
    totalResources: 0,
    pendingResources: 0,
    approvedResources: 0,
    rejectedResources: 0,
    totalDownloads: 0,
  }

  const recentActivity = [
    ...recentResources.map((r) => ({
      id: `res-${r._id}`,
      actor: r.uploadedBy?.fullName || 'Contributor',
      action: r.status === 'pending' ? 'submitted resource for review' : 'published resource',
      target: r.title,
      timestamp: r.createdAt,
    })),
    ...recentUsers.map((u) => ({
      id: `usr-${u._id}`,
      actor: u.fullName,
      action: u.isEmailVerified ? 'joined EduSphere' : 'registered (awaiting OTP)',
      target: `${u.branch} • ${u.academicYear}`,
      timestamp: u.createdAt,
    })),
  ]
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
    .slice(0, 10)

  return sendSuccess(res, {
    message: 'Admin dashboard statistics retrieved.',
    data: {
      stats: {
        totalStudents: uStats.totalStudents,
        verifiedStudents: uStats.verifiedStudents,
        totalResources: rStats.totalResources,
        pendingResources: rStats.pendingResources,
        approvedResources: rStats.approvedResources,
        rejectedResources: rStats.rejectedResources,
        totalDownloads: rStats.totalDownloads,
        totalQuizAttempts,
      },
      recentActivity,
    },
  })
})

export const listUsers = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, q = '', branch, status } = req.query
  const filter = { role: 'student' }

  if (branch && branch !== 'All') filter.branch = branch
  if (status === 'active') filter.isActive = true
  if (status === 'inactive') filter.isActive = false
  if (q && q.trim()) {
    const regex = new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
    filter.$or = [{ fullName: regex }, { email: regex }, { collegeName: regex }]
  }

  const pageNum = Math.max(1, Number(page) || 1)
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 20))

  const [users, total] = await Promise.all([
    User.find(filter)
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum),
    User.countDocuments(filter),
  ])

  return sendSuccess(res, {
    message: 'Users retrieved.',
    data: {
      users,
      pagination: { page: pageNum, limit: limitNum, total, pages: Math.ceil(total / limitNum) },
    },
  })
})

export const toggleUserStatus = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id)
  if (!user) {
    throw new ApiError(404, 'User not found.')
  }
  if (user._id.toString() === req.user._id.toString()) {
    throw new ApiError(400, 'You cannot deactivate your own administrator account.')
  }
  if (user.role === 'admin') {
    throw new ApiError(403, 'Cannot modify another administrator account status via this endpoint.')
  }

  user.isActive = req.body?.isActive !== undefined ? Boolean(req.body.isActive) : !user.isActive
  await user.save()

  return sendSuccess(res, {
    message: `Account ${user.isActive ? 'activated' : 'deactivated'} successfully.`,
    data: { user },
  })
})

export const getPendingResources = asyncHandler(async (_req, res) => {
  const resources = await Resource.find({ status: 'pending' })
    .sort({ createdAt: 1 })
    .populate('subject', 'subjectName subjectCode')
    .populate('uploadedBy', 'fullName email collegeName branch')

  return sendSuccess(res, {
    message: 'Pending resource submissions retrieved.',
    data: { resources },
  })
})

export const approveResource = asyncHandler(async (req, res) => {
  const resource = await Resource.findById(req.params.id)
  if (!resource) {
    throw new ApiError(404, 'Resource not found.')
  }

  await runInTransaction(async (session) => {
    const opts = session ? { session } : {}
    resource.status = 'approved'
    resource.rejectionReason = ''
    await resource.save(opts)

    await Notification.create(
      [
        {
          userId: resource.uploadedBy,
          title: 'Resource Approved',
          message: `Your submission "${resource.title}" has been approved and is now live in the library.`,
          type: 'resource_approved',
          link: `/resources/${resource._id}`,
        },
      ],
      opts
    )
  })

  return sendSuccess(res, {
    message: 'Resource approved successfully.',
    data: { resource },
  })
})

export const rejectResource = asyncHandler(async (req, res) => {
  const resource = await Resource.findById(req.params.id)
  if (!resource) {
    throw new ApiError(404, 'Resource not found.')
  }

  const reason = String(req.body?.reason || req.body?.rejectionReason || '').trim()
  if (!reason) {
    throw new ApiError(400, 'Please provide a rejection reason.')
  }

  await runInTransaction(async (session) => {
    const opts = session ? { session } : {}
    resource.status = 'rejected'
    resource.rejectionReason = reason
    await resource.save(opts)

    await Notification.create(
      [
        {
          userId: resource.uploadedBy,
          title: 'Resource Needs Revision',
          message: `Your submission "${resource.title}" was rejected: ${reason}`,
          type: 'resource_rejected',
          link: '/peer-sharing',
        },
      ],
      opts
    )
  })

  return sendSuccess(res, {
    message: 'Resource rejected.',
    data: { resource },
  })
})

export const adminUploadResource = createResource
export const adminDeleteResource = deleteResource

// Subject management
export const listSubjects = asyncHandler(async (req, res) => {
  const filter = {}
  if (req.query.branch && req.query.branch !== 'All') filter.branch = req.query.branch
  if (req.query.semester && req.query.semester !== 'All') {
    filter.semester = parseSemesterNumber(req.query.semester)
  }

  const subjects = await Subject.find(filter).sort({ semester: 1, subjectName: 1 })
  return sendSuccess(res, { message: 'Subjects retrieved.', data: { subjects } })
})

export const createSubject = asyncHandler(async (req, res) => {
  const { subjectName, subjectCode, branch, semester, academicYear, description } = req.body
  if (!subjectName || !subjectCode || !branch || semester === undefined || !academicYear) {
    throw new ApiError(
      400,
      'subjectName, subjectCode, branch, semester, and academicYear are required.'
    )
  }

  const subject = await Subject.create({
    subjectName,
    subjectCode,
    branch,
    semester: parseSemesterNumber(semester),
    academicYear,
    description: description || '',
  })

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Subject created.',
    data: { subject },
  })
})

export const updateSubject = asyncHandler(async (req, res) => {
  const payload = { ...req.body }
  if (payload.semester !== undefined) {
    payload.semester = parseSemesterNumber(payload.semester)
  }
  const subject = await Subject.findByIdAndUpdate(req.params.id, payload, {
    new: true,
    runValidators: true,
  })
  if (!subject) throw new ApiError(404, 'Subject not found.')
  return sendSuccess(res, { message: 'Subject updated.', data: { subject } })
})

export const deleteSubject = asyncHandler(async (req, res) => {
  const subject = await Subject.findById(req.params.id)
  if (!subject) throw new ApiError(404, 'Subject not found.')

  const linkedCount = await Resource.countDocuments({ subject: subject._id })
  if (linkedCount > 0) {
    throw new ApiError(
      409,
      `Cannot delete subject "${subject.subjectName}" because ${linkedCount} resource(s) reference it.`
    )
  }

  await subject.deleteOne()
  return sendSuccess(res, { message: 'Subject deleted.' })
})

// Announcements management
export const listAnnouncements = asyncHandler(async (req, res) => {
  const filter =
    req.user.role === 'admin'
      ? {}
      : {
          isPublished: true,
          $or: [{ targetAudience: 'all' }, { targetAudience: 'branch', branch: req.user.branch }],
        }

  const announcements = await Announcement.find(filter)
    .sort({ publishedAt: -1, createdAt: -1 })
    .populate('createdBy', 'fullName role')

  return sendSuccess(res, {
    message: 'Announcements retrieved.',
    data: { announcements },
  })
})

export const broadcastAnnouncement = asyncHandler(async (req, res) => {
  const title = String(req.body?.title || '').trim()
  const message = String(req.body?.message || '').trim()
  const targetAudience = req.body?.targetAudience === 'branch' ? 'branch' : 'all'
  const branch = targetAudience === 'branch' ? String(req.body?.branch || '').trim() : ''
  const isPublished = req.body?.isPublished !== undefined ? Boolean(req.body.isPublished) : true

  if (!title || !message) {
    throw new ApiError(400, 'Announcement title and message are required.')
  }
  if (targetAudience === 'branch' && !branch) {
    throw new ApiError(400, 'Branch is required for branch-targeted announcements.')
  }

  const { announcement, recipientCount } = await runInTransaction(async (session) => {
    const opts = session ? { session } : {}
    const [created] = await Announcement.create(
      [
        {
          title,
          message,
          createdBy: req.user._id,
          targetAudience,
          branch,
          isPublished,
          publishedAt: isPublished ? new Date() : null,
        },
      ],
      opts
    )

    let count = 0
    if (isPublished) {
      const userFilter = { isActive: true, isEmailVerified: true }
      if (targetAudience === 'branch') userFilter.branch = branch

      const users = await User.find(userFilter).select('_id').session(session || null)
      count = users.length
      if (users.length > 0) {
        await Notification.insertMany(
          users.map((u) => ({
            userId: u._id,
            title,
            message,
            type: 'announcement',
            link: '/notifications',
          })),
          opts
        )
      }
    }

    return { announcement: created, recipientCount: count }
  })

  return sendSuccess(res, {
    statusCode: 201,
    message: isPublished
      ? `Announcement published to ${recipientCount} verified user(s).`
      : 'Announcement saved as draft.',
    data: { announcement, recipients: recipientCount },
  })
})

export const toggleAnnouncementPublish = asyncHandler(async (req, res) => {
  const announcement = await Announcement.findById(req.params.id)
  if (!announcement) throw new ApiError(404, 'Announcement not found.')

  announcement.isPublished =
    req.body?.isPublished !== undefined ? Boolean(req.body.isPublished) : !announcement.isPublished
  announcement.publishedAt = announcement.isPublished ? new Date() : null
  await announcement.save()

  return sendSuccess(res, {
    message: `Announcement ${announcement.isPublished ? 'published' : 'unpublished'}.`,
    data: { announcement },
  })
})
