/**
 * Messenger Controller
 * Handles HTTP requests for messaging endpoints.
 * Clients can privately message vendors from vendor profiles.
 * Login optional - non-logged users default to 'Alien' username.
 * Shows vendor online/offline status.
 */

const { messengerService, vendorService } = require("../services");
const {
  sendSuccess,
  sendCreated,
  DEFAULT_GUEST_USERNAME,
} = require("../utils");
const { asyncHandler } = require("../middleware");
const { v4: uuidv4 } = require("uuid");

/**
 * POST /messages
 * Send a message to a vendor
 * Optional authentication - guests can message too
 */
const sendMessage = asyncHandler(async (req, res) => {
  const { vendorId, content } = req.body;

  // Get vendor profile to find vendor user ID
  const vendor = await vendorService.getVendorProfileById(vendorId);

  // Determine sender info
  const isLoggedIn = !!req.user;
  const senderUserId = isLoggedIn ? req.user.id : null;
  const senderType = isLoggedIn ? "client" : "guest";

  // For guests, generate or use session ID
  const guestSessionId = !isLoggedIn
    ? req.headers["x-guest-session"] || uuidv4()
    : null;

  // Get or create conversation
  const conversation = await messengerService.getOrCreateConversation(
    senderUserId,
    vendor.user_id,
    guestSessionId
  );

  // Send message
  const message = await messengerService.sendMessage({
    conversationId: conversation.id,
    senderUserId,
    senderType,
    content,
    guestUsername: req.body.guestUsername || DEFAULT_GUEST_USERNAME,
  });

  // Include guest session ID in response for guests to use in future requests
  const responseData = { message, conversationId: conversation.id };
  if (!isLoggedIn) {
    responseData.guestSessionId = guestSessionId;
  }

  return sendCreated(res, responseData, "Message sent");
});

/**
 * GET /messages/conversations/:conversationId
 * Get messages in a conversation
 */
const getMessages = asyncHandler(async (req, res) => {
  const { conversationId } = req.params;
  const { limit, before } = req.query;

  const messages = await messengerService.getConversationMessages(
    conversationId,
    {
      limit: parseInt(limit, 10) || 50,
      before,
    }
  );

  return sendSuccess(res, messages);
});

/**
 * GET /messages/conversations
 * Get user's conversations (different behavior for client vs vendor)
 */
const getConversations = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const userType = req.user.profile.user_type;

  let conversations;
  if (userType === "vendor") {
    conversations = await messengerService.getVendorConversations(userId);
  } else {
    conversations = await messengerService.getClientConversations(userId);
  }

  return sendSuccess(res, conversations);
});

/**
 * POST /messages/conversations/:conversationId/read
 * Mark messages as read
 */
const markAsRead = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const { conversationId } = req.params;

  await messengerService.markMessagesAsRead(conversationId, userId);
  return sendSuccess(res, null, "Messages marked as read");
});

/**
 * GET /vendors/:vendorId/status
 * Get vendor online status
 */
const getVendorStatus = asyncHandler(async (req, res) => {
  const { vendorId } = req.params;

  // Get vendor user ID from profile
  const vendor = await vendorService.getVendorProfileById(vendorId);
  const status = await messengerService.getVendorOnlineStatus(vendor.user_id);

  return sendSuccess(res, status);
});

/**
 * PUT /vendors/automated-response
 * Set vendor's automated response message
 */
const setAutomatedResponse = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const { automatedResponse } = req.body;

  await vendorService.updateVendorProfile(userId, {
    automated_response: automatedResponse,
  });
  return sendSuccess(res, null, "Automated response updated");
});

module.exports = {
  sendMessage,
  getMessages,
  getConversations,
  markAsRead,
  getVendorStatus,
  setAutomatedResponse,
};
