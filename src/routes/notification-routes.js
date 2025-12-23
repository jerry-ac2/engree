/**
 * Notification Routes
 * Routes for user notifications.
 * All routes require authentication.
 */

const express = require("express");
const router = express.Router();
const { notificationController } = require("../controllers");
const { requireAuth, uuidParamRules, validate } = require("../middleware");

// All notification routes require authentication
router.use(requireAuth);

/**
 * GET /notifications
 * Get user's notifications
 */
router.get("/", notificationController.getNotifications);

/**
 * GET /notifications/count
 * Get unread notification count
 */
router.get("/count", notificationController.getUnreadCount);

/**
 * PUT /notifications/:notificationId/read
 * Mark a notification as read
 */
router.put(
  "/:notificationId/read",
  uuidParamRules("notificationId"),
  validate,
  notificationController.markAsRead
);

/**
 * PUT /notifications/read-all
 * Mark all notifications as read
 */
router.put("/read-all", notificationController.markAllAsRead);

module.exports = router;
