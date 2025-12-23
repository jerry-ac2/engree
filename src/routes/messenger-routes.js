/**
 * Messenger Routes
 * Routes for private messaging between clients and vendors.
 * Login optional for sending messages - non-logged users default to 'Alien'.
 */

const express = require("express");
const router = express.Router();
const { messengerController } = require("../controllers");
const {
  requireAuth,
  requireVendor,
  optionalAuth,
  messageRateLimiter,
  sendMessageRules,
  validate,
  uuidParamRules,
} = require("../middleware");

/**
 * POST /messages
 * Send a message to a vendor
 * Login OPTIONAL - guests can message with 'Alien' username
 */
router.post(
  "/",
  optionalAuth,
  messageRateLimiter,
  sendMessageRules,
  validate,
  messengerController.sendMessage
);

/**
 * GET /messages/conversations
 * Get user's conversations (requires login)
 */
router.get("/conversations", requireAuth, messengerController.getConversations);

/**
 * GET /messages/conversations/:conversationId
 * Get messages in a conversation
 */
router.get(
  "/conversations/:conversationId",
  requireAuth,
  uuidParamRules("conversationId"),
  validate,
  messengerController.getMessages
);

/**
 * POST /messages/conversations/:conversationId/read
 * Mark messages as read
 */
router.post(
  "/conversations/:conversationId/read",
  requireAuth,
  uuidParamRules("conversationId"),
  validate,
  messengerController.markAsRead
);

/**
 * GET /messages/vendors/:vendorId/status
 * Get vendor's online/offline status (public)
 */
router.get(
  "/vendors/:vendorId/status",
  uuidParamRules("vendorId"),
  validate,
  messengerController.getVendorStatus
);

/**
 * PUT /messages/automated-response
 * Set vendor's automated response (requires vendor login)
 */
router.put(
  "/automated-response",
  requireVendor,
  messengerController.setAutomatedResponse
);

module.exports = router;
