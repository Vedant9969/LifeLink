const Notification = require('./notification.model');
const { getIO } = require('../../config/socket');
const { SOCKET_EVENTS, NOTIFICATION_SEVERITY, NOTIFICATION_TYPE } = require('../../constants');
const logger = require('../../config/logger');

/**
 * Emit Socket event to a targeted room
 */
const emitToRoom = (roomName, eventName, data) => {
  try {
    const io = getIO();
    if (io) {
      io.to(roomName).emit(eventName, data);
      logger.debug(`Socket event emitted to room [${roomName}]: ${eventName}`);
    }
  } catch (err) {
    logger.debug(`Socket emit skipped: ${err.message}`);
  }
};

/**
 * Create and persist a single notification, then emit real-time event to recipient's private room
 */
const createNotification = async ({
  recipient,
  type,
  title,
  message,
  severity = NOTIFICATION_SEVERITY.INFO,
  entityType = null,
  entityId = null,
  metadata = {}
}) => {
  if (!recipient) {
    throw new Error('Notification recipient is required');
  }

  const notification = new Notification({
    recipient,
    type,
    title: title.trim(),
    message: message.trim(),
    severity,
    entityType,
    entityId: entityId || null,
    metadata: metadata || {}
  });

  await notification.save();

  const payload = {
    id: notification._id,
    recipient: notification.recipient,
    type: notification.type,
    title: notification.title,
    message: notification.message,
    severity: notification.severity,
    entityType: notification.entityType,
    entityId: notification.entityId,
    metadata: notification.metadata,
    isRead: notification.isRead,
    createdAt: notification.createdAt
  };

  // Push real-time event to the specific recipient's room
  emitToRoom(`user_${recipient}`, SOCKET_EVENTS.NOTIFICATION_RECEIVED, payload);
  emitToRoom(`user_${recipient}`, SOCKET_EVENTS.NOTIFICATION_CREATED, payload);

  return notification;
};

/**
 * Batch-notify multiple recipients (e.g. all administrators or coordinators)
 */
const notifyUsers = async (recipientIds = [], notificationData) => {
  if (!Array.isArray(recipientIds) || recipientIds.length === 0) return [];

  const uniqueRecipients = [...new Set(recipientIds.map((id) => id.toString()))];
  const promises = uniqueRecipients.map((recipientId) =>
    createNotification({
      ...notificationData,
      recipient: recipientId
    }).catch((err) => {
      logger.warn(`Failed to notify recipient ${recipientId}: ${err.message}`);
      return null;
    })
  );

  const results = await Promise.all(promises);
  return results.filter(Boolean);
};

/**
 * Get paginated notifications for the logged-in user
 */
const getUserNotifications = async (userId, query = {}) => {
  const { page = 1, limit = 20, isRead, severity, type } = query;
  const filter = { recipient: userId };

  if (isRead !== undefined) {
    filter.isRead = isRead === 'true' || isRead === true;
  }

  if (severity) {
    filter.severity = severity;
  }

  if (type) {
    filter.type = type;
  }

  const skip = (Math.max(1, parseInt(page, 10)) - 1) * Math.max(1, parseInt(limit, 10));
  const take = Math.min(50, Math.max(1, parseInt(limit, 10)));

  const [notifications, total, unreadCount] = await Promise.all([
    Notification.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(take),
    Notification.countDocuments(filter),
    Notification.countDocuments({ recipient: userId, isRead: false })
  ]);

  return {
    notifications,
    meta: {
      total,
      page: parseInt(page, 10),
      limit: take,
      pages: Math.ceil(total / take),
      unreadCount
    }
  };
};

/**
 * Get count of unread notifications for a user
 */
const getUnreadCount = async (userId) => {
  const unreadCount = await Notification.countDocuments({ recipient: userId, isRead: false });
  return { unreadCount };
};

/**
 * Mark a single notification as read
 */
const markAsRead = async (notificationId, userId) => {
  const notification = await Notification.findById(notificationId);
  if (!notification) {
    const error = new Error('Notification not found');
    error.statusCode = 404;
    error.code = 'NOTIFICATION_NOT_FOUND';
    throw error;
  }

  if (notification.recipient.toString() !== userId.toString()) {
    const error = new Error('Unauthorized to modify this notification');
    error.statusCode = 403;
    error.code = 'FORBIDDEN_RESOURCE';
    throw error;
  }

  notification.isRead = true;
  notification.readAt = new Date();
  await notification.save();

  return notification;
};

/**
 * Mark all unread notifications for a user as read
 */
const markAllAsRead = async (userId) => {
  const result = await Notification.updateMany(
    { recipient: userId, isRead: false },
    { $set: { isRead: true, readAt: new Date() } }
  );

  return { modifiedCount: result.modifiedCount };
};

/**
 * Delete a user's notification
 */
const deleteNotification = async (notificationId, userId) => {
  const notification = await Notification.findById(notificationId);
  if (!notification) {
    const error = new Error('Notification not found');
    error.statusCode = 404;
    error.code = 'NOTIFICATION_NOT_FOUND';
    throw error;
  }

  if (notification.recipient.toString() !== userId.toString()) {
    const error = new Error('Unauthorized to delete this notification');
    error.statusCode = 403;
    error.code = 'FORBIDDEN_RESOURCE';
    throw error;
  }

  await Notification.deleteOne({ _id: notificationId });

  return { id: notificationId, deleted: true };
};

module.exports = {
  createNotification,
  notifyUsers,
  getUserNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  deleteNotification
};
