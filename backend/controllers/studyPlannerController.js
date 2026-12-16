import mongoose from 'mongoose'
import { StudyTask } from '../models/StudyTask.js'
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

export const createTask = asyncHandler(async (req, res) => {
  const subjectId = await resolveSubjectId(req.body.subject)

  const task = await StudyTask.create({
    ...req.body,
    subject: subjectId,
    userId: req.user._id,
  })
  await task.populate('subject', 'subjectName subjectCode')

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Study task created.',
    data: { task },
  })
})

export const getTasks = asyncHandler(async (req, res) => {
  const { status, subject } = req.query
  const filter = { userId: req.user._id }
  if (status && ['pending', 'completed'].includes(status)) filter.status = status
  if (subject) filter.subject = await resolveSubjectId(subject)

  const tasks = await StudyTask.find(filter)
    .populate('subject', 'subjectName subjectCode')
    .sort({ dueDate: 1, createdAt: -1 })

  return sendSuccess(res, {
    message: 'Study tasks retrieved.',
    data: { tasks },
  })
})

export const updateTask = asyncHandler(async (req, res) => {
  const task = await StudyTask.findOne({ _id: req.params.id, userId: req.user._id })
  if (!task) {
    throw new ApiError(404, 'Study task not found.')
  }

  if (req.body.subject !== undefined) {
    task.subject = await resolveSubjectId(req.body.subject)
  }

  const allowed = ['title', 'description', 'dueDate', 'priority', 'durationMin', 'status']
  for (const field of allowed) {
    if (req.body[field] !== undefined) {
      task[field] = req.body[field]
    }
  }
  if (task.status === 'completed' && !task.completedAt) {
    task.completedAt = new Date()
  } else if (task.status === 'pending') {
    task.completedAt = null
  }

  await task.save()
  await task.populate('subject', 'subjectName subjectCode')

  return sendSuccess(res, {
    message: 'Study task updated.',
    data: { task },
  })
})

export const completeTask = asyncHandler(async (req, res) => {
  const task = await StudyTask.findOne({ _id: req.params.id, userId: req.user._id })
  if (!task) {
    throw new ApiError(404, 'Study task not found.')
  }

  const toggle =
    req.body?.completed !== undefined
      ? Boolean(req.body.completed)
      : task.status !== 'completed'
  task.status = toggle ? 'completed' : 'pending'
  task.completedAt = toggle ? new Date() : null
  await task.save()

  return sendSuccess(res, {
    message: `Study task marked as ${task.status}.`,
    data: { task },
  })
})

export const deleteTask = asyncHandler(async (req, res) => {
  const deleted = await StudyTask.findOneAndDelete({
    _id: req.params.id,
    userId: req.user._id,
  })
  if (!deleted) {
    throw new ApiError(404, 'Study task not found.')
  }

  return sendSuccess(res, { message: 'Study task deleted.' })
})

export const getWeeklySchedule = asyncHandler(async (req, res) => {
  const rangeDays = req.query.range === 'monthly' ? 30 : 7
  const start = new Date()
  start.setHours(0, 0, 0, 0)
  const end = new Date(start.getTime() + rangeDays * 24 * 60 * 60 * 1000)

  const tasks = await StudyTask.find({
    userId: req.user._id,
    dueDate: { $gte: start, $lt: end },
  })
    .populate('subject', 'subjectName subjectCode')
    .sort({ dueDate: 1 })

  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  const schedule = {}
  for (const d of days) schedule[d] = []

  for (const task of tasks) {
    const dayName = days[new Date(task.dueDate).getDay()]
    schedule[dayName].push(task)
  }

  return sendSuccess(res, {
    message: `${rangeDays === 30 ? 'Monthly' : 'Weekly'} study schedule retrieved.`,
    data: { schedule, tasks },
  })
})
