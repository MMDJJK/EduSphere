import { Notification } from '../models/Notification.js'
import { ApiError, asyncHandler, sendSuccess } from '../utils/ApiError.js'

export const getNotifications = asyncHandler(async (req, res) => {
  const notifications = await Notification.find({ userId: req.user._id })
    .sort({ createdAt: -1 })
    .limit(50)

  const unreadCount = notifications.filter((n) => !n.isRead).length

  return sendSuccess(res, {
    message: 'Notifications retrieved.',
    data: { notifications, unreadCount },
  })
})

export const markAsRead = asyncHandler(async (req, res) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, userId: req.user._id },
    { $set: { isRead: true } },
    { new: true }
  )

  if (!notification) {
    throw new ApiError(404, 'Notification not found.')
  }

  return sendSuccess(res, {
    message: 'Notification marked as read.',
    data: { notification },
  })
})

export const markAllAsRead = asyncHandler(async (req, res) => {
  await Notification.updateMany(
    { userId: req.user._id, isRead: false },
    { $set: { isRead: true } }
  )

  return sendSuccess(res, { message: 'All notifications marked as read.' })
})

export const deleteNotification = asyncHandler(async (req, res) => {
  const deleted = await Notification.findOneAndDelete({
    _id: req.params.id,
    userId: req.user._id,
  })
  if (!deleted) {
    throw new ApiError(404, 'Notification not found.')
  }

  return sendSuccess(res, { message: 'Notification deleted.' })
})
