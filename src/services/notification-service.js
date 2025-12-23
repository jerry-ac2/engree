/**
 * Notification Service
 * Handles sending notifications to users.
 * Vendors are notified when services are added to cart/wishlist.
 */

const { supabaseAdmin } = require("../config");

/**
 * Create a notification
 * @param {string} userId - User ID to notify
 * @param {string} type - Notification type
 * @param {string} message - Notification message
 * @param {Object} metadata - Additional data
 * @returns {Object} Created notification
 */
const createNotification = async (userId, type, message, metadata = {}) => {
  const { data, error } = await supabaseAdmin
    .from("notifications")
    .insert({
      user_id: userId,
      type,
      message,
      metadata,
      is_read: false,
    })
    .select()
    .single();

  if (error) {
    console.error("Error creating notification:", error);
    return null;
  }

  return data;
};

/**
 * Notify a vendor
 * @param {string} vendorUserId - Vendor user ID
 * @param {string} type - Notification type
 * @param {string} message - Notification message
 */
const notifyVendor = async (vendorUserId, type, message) => {
  return createNotification(vendorUserId, type, message);
};

/**
 * Notify a user (client or vendor)
 * @param {string} userId - User ID
 * @param {string} type - Notification type
 * @param {string} message - Notification message
 */
const notifyUser = async (userId, type, message) => {
  return createNotification(userId, type, message);
};

/**
 * Get user's notifications
 * @param {string} userId - User ID
 * @param {Object} options - Query options
 * @returns {Array} Notifications
 */
const getUserNotifications = async (userId, options = {}) => {
  const { limit = 20, offset = 0, unreadOnly = false } = options;

  let query = supabaseAdmin
    .from("notifications")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (unreadOnly) {
    query = query.eq("is_read", false);
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(error.message);
  }

  return data;
};

/**
 * Mark notification as read
 * @param {string} notificationId - Notification ID
 * @param {string} userId - User ID (for ownership check)
 */
const markAsRead = async (notificationId, userId) => {
  const { error } = await supabaseAdmin
    .from("notifications")
    .update({ is_read: true })
    .eq("id", notificationId)
    .eq("user_id", userId);

  if (error) {
    throw new Error(error.message);
  }
};

/**
 * Mark all notifications as read
 * @param {string} userId - User ID
 */
const markAllAsRead = async (userId) => {
  const { error } = await supabaseAdmin
    .from("notifications")
    .update({ is_read: true })
    .eq("user_id", userId)
    .eq("is_read", false);

  if (error) {
    throw new Error(error.message);
  }
};

/**
 * Get unread notification count
 * @param {string} userId - User ID
 * @returns {number} Unread count
 */
const getUnreadCount = async (userId) => {
  const { count, error } = await supabaseAdmin
    .from("notifications")
    .select("*", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("is_read", false);

  if (error) {
    throw new Error(error.message);
  }

  return count || 0;
};

/**
 * Delete old notifications (cleanup)
 * @param {number} daysOld - Delete notifications older than this many days
 */
const deleteOldNotifications = async (daysOld = 30) => {
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - daysOld);

  const { error } = await supabaseAdmin
    .from("notifications")
    .delete()
    .lt("created_at", cutoffDate.toISOString());

  if (error) {
    console.error("Error deleting old notifications:", error);
  }
};

module.exports = {
  createNotification,
  notifyVendor,
  notifyUser,
  getUserNotifications,
  markAsRead,
  markAllAsRead,
  getUnreadCount,
  deleteOldNotifications,
};
