import path from 'path'
import crypto from 'crypto'
import mongoose from 'mongoose'
import { Resource } from '../models/Resource.js'
import { Subject } from '../models/Subject.js'
import { Bookmark } from '../models/Bookmark.js'
import { Review } from '../models/Review.js'
import { ResourceView } from '../models/ResourceView.js'
import { User } from '../models/User.js'
import { Notification } from '../models/Notification.js'
import { ApiError, asyncHandler, sendSuccess } from '../utils/ApiError.js'
import { normalizeCategory, parseSemesterNumber } from '../utils/parsers.js'
import { runInTransaction } from '../utils/runTransaction.js'
import {
  deleteFromCloudinary,
  isCloudinaryConfigured,
  uploadBufferToCloudinary,
} from '../config/cloudinary.js'

function buildSortOption(sort) {
  if (sort === 'downloads') return { downloadCount: -1, createdAt: -1 }
  if (sort === 'popular') return { viewCount: -1, averageRating: -1 }
  if (sort === 'alpha') return { title: 1 }
  return { createdAt: -1 }
}

function escapeRegex(str = '') {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

async function resolveSubjectId(subjectInput) {
  const val = String(subjectInput || '').trim()
  if (!val) throw new ApiError(400, 'Subject is required.')

  if (mongoose.Types.ObjectId.isValid(val)) {
    const found = await Subject.findById(val)
    if (!found) throw new ApiError(404, 'Referenced subject not found.')
    return found._id
  }

  const foundByName = await Subject.findOne({
    $or: [
      { subjectName: new RegExp(`^${escapeRegex(val)}$`, 'i') },
      { subjectCode: val.toUpperCase() },
    ],
  })
  if (!foundByName) {
    throw new ApiError(400, `Subject "${val}" does not exist. Create or select a valid subject.`)
  }
  return foundByName._id
}

async function buildSearchFilter(q) {
  const regex = new RegExp(escapeRegex(q.trim()), 'i')
  const matchingSubjects = await Subject.find({
    $or: [{ subjectName: regex }, { subjectCode: regex }],
  }).select('_id')
  const subjectIds = matchingSubjects.map((s) => s._id)

  return {
    $or: [
      { title: regex },
      { description: regex },
      { keywords: regex },
      ...(subjectIds.length > 0 ? [{ subject: { $in: subjectIds } }] : []),
    ],
  }
}

export const listResources = asyncHandler(async (req, res) => {
  const {
    page = 1,
    limit = 20,
    q = '',
    course,
    branch,
    academicYear,
    semester,
    subject,
    category,
    sort = 'recent',
    mine,
  } = req.query

  const filter = {}
  if (mine === 'true' && req.user) {
    filter.uploadedBy = req.user._id
  } else {
    filter.status = 'approved'
  }

  if (course && course !== 'All') filter.course = course
  if (branch && branch !== 'All') filter.branch = branch
  if (academicYear && academicYear !== 'All') filter.academicYear = academicYear
  if (semester && semester !== 'All') filter.semester = parseSemesterNumber(semester)
  if (category && category !== 'All') filter.category = normalizeCategory(category)

  if (subject && subject !== 'All') {
    if (mongoose.Types.ObjectId.isValid(subject)) {
      filter.subject = subject
    } else {
      const subDoc = await Subject.findOne({
        subjectName: new RegExp(`^${escapeRegex(subject)}$`, 'i'),
      }).select('_id')
      if (subDoc) filter.subject = subDoc._id
    }
  }

  if (q && q.trim()) {
    Object.assign(filter, await buildSearchFilter(q))
  }

  const pageNum = Math.max(1, Number(page) || 1)
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 20))
  const skip = (pageNum - 1) * limitNum

  const [items, total] = await Promise.all([
    Resource.find(filter)
      .sort(buildSortOption(sort))
      .skip(skip)
      .limit(limitNum)
      .populate('subject', 'subjectName subjectCode')
      .populate('uploadedBy', 'fullName role collegeName'),
    Resource.countDocuments(filter),
  ])

  return sendSuccess(res, {
    message: 'Resources retrieved successfully.',
    data: {
      resources: items,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum),
      },
    },
  })
})

export const searchResources = asyncHandler(async (req, res) => {
  const q = String(req.query.q || '').trim()
  if (!q) {
    return sendSuccess(res, {
      message: 'Enter a search keyword.',
      data: { resources: [], total: 0 },
    })
  }

  const searchCondition = await buildSearchFilter(q)
  const items = await Resource.find({ status: 'approved', ...searchCondition })
    .sort({ viewCount: -1, downloadCount: -1 })
    .limit(30)
    .populate('subject', 'subjectName subjectCode')
    .populate('uploadedBy', 'fullName role')

  return sendSuccess(res, {
    message: 'Search results retrieved.',
    data: { resources: items, total: items.length },
  })
})

export const getResourcesByCategory = asyncHandler(async (req, res) => {
  const category = normalizeCategory(decodeURIComponent(req.params.category))
  const items = await Resource.find({ status: 'approved', category })
    .sort({ createdAt: -1 })
    .populate('subject', 'subjectName subjectCode')
    .populate('uploadedBy', 'fullName role')

  return sendSuccess(res, {
    message: `Resources for category "${category}" retrieved.`,
    data: { resources: items },
  })
})

export const getResourcesBySubject = asyncHandler(async (req, res) => {
  const param = decodeURIComponent(req.params.subjectId)
  const subjectId = await resolveSubjectId(param)

  const items = await Resource.find({ status: 'approved', subject: subjectId })
    .sort({ createdAt: -1 })
    .populate('subject', 'subjectName subjectCode')
    .populate('uploadedBy', 'fullName role')

  return sendSuccess(res, {
    message: 'Subject resources retrieved.',
    data: { resources: items },
  })
})

export const getResourceById = asyncHandler(async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    throw new ApiError(400, 'Invalid resource ID.')
  }

  const resource = await Resource.findById(req.params.id)
    .populate('subject', 'subjectName subjectCode branch semester')
    .populate('uploadedBy', 'fullName role collegeName')

  if (!resource) {
    throw new ApiError(404, 'Resource not found.')
  }

  const isOwner = resource.uploadedBy?._id?.toString() === req.user._id.toString()
  const isAdmin = req.user.role === 'admin'
  if (resource.status !== 'approved' && !isOwner && !isAdmin) {
    throw new ApiError(403, 'This resource is not publicly available.')
  }

  // Deduplicate rapid repeated views within a 5-minute window
  const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000)
  const recentView = await ResourceView.findOne({
    userId: req.user._id,
    resourceId: resource._id,
    viewedAt: { $gte: fiveMinutesAgo },
  })

  if (recentView) {
    recentView.viewedAt = new Date()
    await recentView.save()
  } else {
    await runInTransaction(async (session) => {
      const opts = session ? { session } : {}
      await Resource.findByIdAndUpdate(resource._id, { $inc: { viewCount: 1 } }, opts)
      await ResourceView.create(
        [{ userId: req.user._id, resourceId: resource._id, viewedAt: new Date() }],
        opts
      )
    })
    resource.viewCount += 1
  }

  return sendSuccess(res, {
    message: 'Resource details retrieved.',
    data: { resource },
  })
})

export const createResource = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, 'Please attach a valid PDF, DOC, or DOCX file.')
  }

  if (!isCloudinaryConfigured()) {
    throw new ApiError(
      503,
      'Cloudinary file storage is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in backend/.env.'
    )
  }

  const subjectId = await resolveSubjectId(req.body.subject)

  const ext = path.extname(req.file.originalname || '.pdf').toLowerCase()
  const safeBase = path
    .basename(req.file.originalname || 'resource', ext)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 48)
  const publicId = `${safeBase || 'document'}-${crypto.randomBytes(6).toString('hex')}`

  const uploaded = await uploadBufferToCloudinary(req.file.buffer, {
    folder: 'edusphere/resources',
    publicId,
    resourceType: 'raw',
  })

  const isAdmin = req.user.role === 'admin'
  const keywords =
    req.body.keywords?.length > 0 ? req.body.keywords : req.body.tags || []

  try {
    const resource = await runInTransaction(async (session) => {
      const opts = session ? { session } : {}
      const [created] = await Resource.create(
        [
          {
            title: req.body.title,
            description: req.body.description,
            subject: subjectId,
            course: req.body.course || 'B.Tech',
            branch: req.body.branch,
            semester: req.body.semester,
            academicYear: req.body.academicYear,
            category: req.body.category,
            keywords,
            fileUrl: uploaded.secure_url,
            publicId: uploaded.public_id,
            fileType: ext.replace('.', '').toUpperCase(),
            fileSize: req.file.size,
            uploadedBy: req.user._id,
            status: isAdmin ? 'approved' : 'pending',
          },
        ],
        opts
      )

      if (isAdmin) {
        const matchingStudents = await User.find({
          role: 'student',
          isActive: true,
          isEmailVerified: true,
          branch: created.branch,
        })
          .select('_id')
          .session(session || null)

        if (matchingStudents.length > 0) {
          await Notification.insertMany(
            matchingStudents.map((stu) => ({
              userId: stu._id,
              title: `New Resource: ${created.title}`,
              message: `Semester ${created.semester} (${created.category}) material is now available in the library.`,
              type: 'new_resource',
              link: `/resources/${created._id}`,
            })),
            opts
          )
        }
      }

      return created
    })

    return sendSuccess(res, {
      statusCode: 201,
      message: isAdmin
        ? 'Resource uploaded and published to library.'
        : 'Resource submitted and awaiting administrator approval.',
      data: { resource },
    })
  } catch (dbErr) {
    await deleteFromCloudinary(uploaded.public_id, 'raw').catch(() => {})
    throw dbErr
  }
})

export const updateResource = asyncHandler(async (req, res) => {
  const resource = await Resource.findById(req.params.id)
  if (!resource) {
    throw new ApiError(404, 'Resource not found.')
  }

  const isOwner = resource.uploadedBy.toString() === req.user._id.toString()
  const isAdmin = req.user.role === 'admin'
  if (!isAdmin && (!isOwner || resource.status === 'approved')) {
    throw new ApiError(403, 'You are not authorized to edit this resource.')
  }

  if (req.body.subject !== undefined) {
    resource.subject = await resolveSubjectId(req.body.subject)
  }

  const allowedFields = [
    'title',
    'description',
    'course',
    'branch',
    'semester',
    'academicYear',
    'category',
    'keywords',
  ]

  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      resource[field] = req.body[field]
    }
  }

  await resource.save()

  return sendSuccess(res, {
    message: 'Resource updated successfully.',
    data: { resource },
  })
})

export const deleteResource = asyncHandler(async (req, res) => {
  const resource = await Resource.findById(req.params.id)
  if (!resource) {
    throw new ApiError(404, 'Resource not found.')
  }

  const isOwner = resource.uploadedBy.toString() === req.user._id.toString()
  const isAdmin = req.user.role === 'admin'
  if (!isAdmin && !isOwner) {
    throw new ApiError(403, 'You are not authorized to delete this resource.')
  }

  await deleteFromCloudinary(resource.publicId, 'raw').catch(() => {})

  await runInTransaction(async (session) => {
    const opts = session ? { session } : {}
    await Bookmark.deleteMany({ resourceId: resource._id }, opts)
    await Review.deleteMany({ resourceId: resource._id }, opts)
    await ResourceView.deleteMany({ resourceId: resource._id }, opts)
    await Resource.deleteOne({ _id: resource._id }, opts)
  })

  return sendSuccess(res, {
    message: 'Resource and related records deleted successfully.',
  })
})

export const downloadResource = asyncHandler(async (req, res) => {
  const resource = await Resource.findById(req.params.id)
  if (!resource) {
    throw new ApiError(404, 'Resource not found.')
  }

  const isOwner = resource.uploadedBy.toString() === req.user._id.toString()
  const isAdmin = req.user.role === 'admin'
  if (resource.status !== 'approved' && !isOwner && !isAdmin) {
    throw new ApiError(403, 'Only approved resources can be downloaded.')
  }

  resource.downloadCount += 1
  await resource.save()

  return sendSuccess(res, {
    message: 'Download URL generated.',
    data: {
      downloadUrl: resource.fileUrl,
      fileName: `${resource.title}.${resource.fileType.toLowerCase()}`,
      downloadCount: resource.downloadCount,
    },
  })
})
