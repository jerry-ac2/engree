/**
 * Messenger Service
 * Handles private messaging between clients and vendors.
 * Login optional - non-logged users default to 'Alien' username.
 * Vendors can set automated responses.
 * Automated reminders at 8h, 24h, 2 days, 1 week.
 * After 1 week, recommend contacting another vendor.
 */

const { supabaseAdmin, environment } = require("../config");
const {
  MESSAGE_STATUS,
  ONLINE_STATUS,
  DEFAULT_GUEST_USERNAME,
} = require("../utils");

/**
 * Get or create a conversation between client and vendor
 * @param {string|null} clientUserId - Client user ID (null if not logged in)
 * @param {string} vendorUserId - Vendor user ID
 * @param {string} guestSessionId - Session ID for non-logged users
 * @returns {Object} Conversation
 */
const getOrCreateConversation = async (
  clientUserId,
  vendorUserId,
  guestSessionId = null
) => {
  // Try to find existing conversation
  let query = supabaseAdmin
    .from("conversations")
    .select("*")
    .eq("vendor_user_id", vendorUserId);

  if (clientUserId) {
    query = query.eq("client_user_id", clientUserId);
  } else {
    query = query.eq("guest_session_id", guestSessionId);
  }

  let { data: conversation } = await query.single();

  // Create if doesn't exist
  if (!conversation) {
    const { data: newConversation, error } = await supabaseAdmin
      .from("conversations")
      .insert({
        client_user_id: clientUserId,
        vendor_user_id: vendorUserId,
        guest_session_id: guestSessionId,
        last_message_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (error) {
      throw new Error(error.message);
    }
    conversation = newConversation;
  }

  return conversation;
};

/**
 * Send a message
 * @param {Object} params - Message parameters
 * @returns {Object} Created message
 */
const sendMessage = async ({
  conversationId,
  senderUserId,
  senderType, // 'client', 'vendor', or 'guest'
  content,
  guestUsername = null,
}) => {
  // Determine display name
  let displayName = DEFAULT_GUEST_USERNAME;

  if (senderType === "guest") {
    displayName = guestUsername || DEFAULT_GUEST_USERNAME;
  } else if (senderUserId) {
    const { data: user } = await supabaseAdmin
      .from("users")
      .select("username")
      .eq("id", senderUserId)
      .single();
    displayName = user?.username || "Unknown User";
  }

  // Create message
  const { data: message, error } = await supabaseAdmin
    .from("messages")
    .insert({
      conversation_id: conversationId,
      sender_user_id: senderUserId,
      sender_type: senderType,
      content,
      display_name: displayName,
      status: MESSAGE_STATUS.SENT,
    })
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }

  // Update conversation last_message_at
  await supabaseAdmin
    .from("conversations")
    .update({ last_message_at: new Date().toISOString() })
    .eq("id", conversationId);

  // Check for vendor automated response
  if (senderType !== "vendor") {
    await checkAndSendAutomatedResponse(conversationId);
  }

  return message;
};

/**
 * Check and send automated response from vendor
 * @param {string} conversationId - Conversation ID
 */
const checkAndSendAutomatedResponse = async (conversationId) => {
  const { data: conversation } = await supabaseAdmin
    .from("conversations")
    .select(
      `
      *,
      vendor_profiles:vendor_user_id(user_id, automated_response)
    `
    )
    .eq("id", conversationId)
    .single();

  if (!conversation?.vendor_profiles?.automated_response) {
    return;
  }

  // Check if vendor is offline
  const { data: vendorProfile } = await supabaseAdmin
    .from("vendor_profiles")
    .select("is_online")
    .eq("user_id", conversation.vendor_user_id)
    .single();

  if (!vendorProfile?.is_online) {
    // Send automated response
    await supabaseAdmin.from("messages").insert({
      conversation_id: conversationId,
      sender_user_id: conversation.vendor_user_id,
      sender_type: "vendor",
      content: conversation.vendor_profiles.automated_response,
      display_name: "Automated Response",
      status: MESSAGE_STATUS.SENT,
      is_automated: true,
    });
  }
};

/**
 * Get conversation messages
 * @param {string} conversationId - Conversation ID
 * @param {Object} options - Query options
 * @returns {Array} Messages
 */
const getConversationMessages = async (conversationId, options = {}) => {
  const { limit = 50, before = null } = options;

  let query = supabaseAdmin
    .from("messages")
    .select("*")
    .eq("conversation_id", conversationId)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (before) {
    query = query.lt("created_at", before);
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(error.message);
  }

  return data.reverse(); // Return in chronological order
};

/**
 * Get vendor's conversations
 * @param {string} vendorUserId - Vendor user ID
 * @returns {Array} Conversations with last message
 */
const getVendorConversations = async (vendorUserId) => {
  const { data, error } = await supabaseAdmin
    .from("conversations")
    .select(
      `
      *,
      client:client_user_id(username),
      latest_message:messages(content, created_at, display_name)
    `
    )
    .eq("vendor_user_id", vendorUserId)
    .order("last_message_at", { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  return data;
};

/**
 * Get client's conversations
 * @param {string} clientUserId - Client user ID
 * @returns {Array} Conversations
 */
const getClientConversations = async (clientUserId) => {
  const { data, error } = await supabaseAdmin
    .from("conversations")
    .select(
      `
      *,
      vendor_profiles:vendor_user_id(business_name, is_online),
      latest_message:messages(content, created_at)
    `
    )
    .eq("client_user_id", clientUserId)
    .order("last_message_at", { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  return data;
};

/**
 * Mark messages as read
 * @param {string} conversationId - Conversation ID
 * @param {string} userId - User who read the messages
 */
const markMessagesAsRead = async (conversationId, userId) => {
  await supabaseAdmin
    .from("messages")
    .update({ status: MESSAGE_STATUS.READ })
    .eq("conversation_id", conversationId)
    .neq("sender_user_id", userId)
    .eq("status", MESSAGE_STATUS.SENT);
};

/**
 * Get vendor online status
 * @param {string} vendorUserId - Vendor user ID
 * @returns {Object} Online status
 */
const getVendorOnlineStatus = async (vendorUserId) => {
  const { data, error } = await supabaseAdmin
    .from("vendor_profiles")
    .select("is_online, last_seen_at")
    .eq("user_id", vendorUserId)
    .single();

  if (error) {
    return { status: ONLINE_STATUS.OFFLINE, lastSeen: null };
  }

  return {
    status: data.is_online ? ONLINE_STATUS.ONLINE : ONLINE_STATUS.OFFLINE,
    lastSeen: data.last_seen_at,
  };
};

/**
 * Check for conversations needing reminders
 * This should be called by a scheduled job
 * Reminders at: 8 hours, 24 hours, 2 days, 1 week
 * After 1 week: Recommend contacting another vendor
 */
const processConversationReminders = async () => {
  const now = new Date();
  const config = environment.messenger;

  // Get conversations with pending client messages
  const { data: conversations } = await supabaseAdmin
    .from("conversations")
    .select(
      `
      *,
      messages(sender_type, created_at, is_automated)
    `
    )
    .order("last_message_at", { ascending: true });

  if (!conversations) return;

  for (const conversation of conversations) {
    // Get last client message
    const clientMessages = conversation.messages.filter(
      (m) => m.sender_type === "client" || m.sender_type === "guest"
    );

    if (clientMessages.length === 0) continue;

    const lastClientMessage = clientMessages[clientMessages.length - 1];
    const lastMessageTime = new Date(lastClientMessage.created_at);
    const hoursSinceMessage = (now - lastMessageTime) / (1000 * 60 * 60);

    // Check if vendor has responded
    const vendorMessages = conversation.messages.filter(
      (m) =>
        m.sender_type === "vendor" &&
        !m.is_automated &&
        new Date(m.created_at) > new Date(lastClientMessage.created_at)
    );

    if (vendorMessages.length > 0) continue; // Vendor has responded

    // Determine which reminder to send
    let reminderType = null;

    if (hoursSinceMessage >= config.reminderDaysFinal * 24) {
      reminderType = "final_week";
    } else if (hoursSinceMessage >= config.reminderDaysThird * 24) {
      reminderType = "two_days";
    } else if (hoursSinceMessage >= config.reminderHoursSecond) {
      reminderType = "24_hours";
    } else if (hoursSinceMessage >= config.reminderHoursFirst) {
      reminderType = "8_hours";
    }

    if (reminderType) {
      await sendReminder(conversation, reminderType);
    }
  }
};

/**
 * Send reminder message
 * @param {Object} conversation - Conversation
 * @param {string} reminderType - Type of reminder
 */
const sendReminder = async (conversation, reminderType) => {
  const messages = {
    "8_hours":
      "Reminder: The vendor has not responded yet. We'll keep you updated.",
    "24_hours":
      "It's been 24 hours. The vendor may be busy. Thank you for your patience.",
    two_days: "It's been 2 days. Consider sending a follow-up message.",
    final_week:
      "It's been a week without response. Would you like to contact another vendor?",
  };

  const shouldShowOtherVendors = reminderType === "final_week";

  await supabaseAdmin.from("messages").insert({
    conversation_id: conversation.id,
    sender_type: "system",
    content: messages[reminderType],
    display_name: "System",
    status: MESSAGE_STATUS.SENT,
    is_automated: true,
    metadata: shouldShowOtherVendors ? { show_other_vendors: true } : null,
  });
};

module.exports = {
  getOrCreateConversation,
  sendMessage,
  getConversationMessages,
  getVendorConversations,
  getClientConversations,
  markMessagesAsRead,
  getVendorOnlineStatus,
  processConversationReminders,
};
