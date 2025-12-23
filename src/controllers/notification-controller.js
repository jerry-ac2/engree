/**
 * Notification Controller
 * Handles HTTP requests for notification endpoints.
 */

const { notificationService } = require("../services");
const { sendSuccess } = require("../utils");
const { asyncHandler } = require("../middleware");

/**
 * GET /notifications
 * Get user's notifications
 */
const getNotifications = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const { limit, offset, unreadOnly } = req.query;

  const notifications = await notificationService.getUserNotifications(userId, {
    limit: parseInt(limit, 10) || 20,
    offset: parseInt(offset, 10) || 0,
    unreadOnly: unreadOnly === "true",
  });

  return sendSuccess(res, notifications);
});

/**
 * GET /notifications/count
 * Get unread notification count
 */
const getUnreadCount = asyncHandler(async (req, res) => {
  const userId = req.user.id;

  const count = await notificationService.getUnreadCount(userId);
  return sendSuccess(res, { unreadCount: count });
});

/**
 * PUT /notifications/:notificationId/read
 * Mark notification as read
 */
const markAsRead = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const { notificationId } = req.params;

  await notificationService.markAsRead(notificationId, userId);
  return sendSuccess(res, null, "Notification marked as read");
});

/**
 * PUT /notifications/read-all
 * Mark all notifications as read
 */
const markAllAsRead = asyncHandler(async (req, res) => {
  const userId = req.user.id;

  await notificationService.markAllAsRead(userId);
  return sendSuccess(res, null, "All notifications marked as read");
});

module.exports = {
  getNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
};
