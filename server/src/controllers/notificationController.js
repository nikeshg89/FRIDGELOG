import { Notification } from '../models/Notification.js';
import { ApiError, asyncHandler } from '../utils/ApiError.js';
import { syncNotificationsForUser } from '../services/notificationService.js';

export const listNotifications = asyncHandler(async (req, res) => {
  if (req.query.sync !== 'false') {
    await syncNotificationsForUser(req.user);
  }

  const filter = { userId: req.user._id };
  if (req.query.unreadOnly === 'true') {
    filter.isRead = false;
  }
  if (req.query.type && req.query.type !== 'All') {
    filter.type = req.query.type;
  }

  const [notifications, unreadCount] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).limit(100).lean(),
    Notification.countDocuments({ userId: req.user._id, isRead: false }),
  ]);

  res.status(200).json({
    success: true,
    unreadCount,
    count: notifications.length,
    notifications,
  });
});

export const markNotificationRead = asyncHandler(async (req, res) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, userId: req.user._id },
    { isRead: true },
    { new: true }
  );

  if (!notification) {
    throw new ApiError(404, 'Notification not found.');
  }

  const unreadCount = await Notification.countDocuments({ userId: req.user._id, isRead: false });

  res.status(200).json({
    success: true,
    notification,
    unreadCount,
  });
});

export const markAllNotificationsRead = asyncHandler(async (req, res) => {
  await Notification.updateMany(
    { userId: req.user._id, isRead: false },
    { $set: { isRead: true } }
  );

  res.status(200).json({
    success: true,
    message: 'All notifications marked as read.',
    unreadCount: 0,
  });
});

export const deleteNotification = asyncHandler(async (req, res) => {
  const deleted = await Notification.findOneAndDelete({
    _id: req.params.id,
    userId: req.user._id,
  });
  if (!deleted) {
    throw new ApiError(404, 'Notification not found.');
  }

  const unreadCount = await Notification.countDocuments({ userId: req.user._id, isRead: false });

  res.status(200).json({
    success: true,
    message: 'Notification deleted.',
    unreadCount,
  });
});
