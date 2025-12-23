/**
 * Constants
 * Application-wide constant values.
 */

// User types
const USER_TYPES = {
  CLIENT: "client",
  VENDOR: "vendor",
};

// Order statuses
const ORDER_STATUS = {
  PENDING: "pending", // Order created, awaiting payment
  PAID: "paid", // Payment received, funds in escrow
  IN_PROGRESS: "in_progress", // Vendor working on order
  COMPLETED: "completed", // Order completed by vendor
  CONFIRMED: "confirmed", // Client confirmed completion, funds released
  CANCELLED: "cancelled", // Order cancelled
  DISPUTED: "disputed", // Dispute raised
};

// Cart item statuses
const CART_ITEM_STATUS = {
  IN_CART: "in_cart",
  IN_WISHLIST: "in_wishlist",
  REMOVED: "removed",
};

// Message statuses
const MESSAGE_STATUS = {
  SENT: "sent",
  DELIVERED: "delivered",
  READ: "read",
};

// Transaction types for wallet
const TRANSACTION_TYPE = {
  DEPOSIT: "deposit",
  WITHDRAWAL: "withdrawal",
  PAYMENT: "payment", // Payment to vendor (escrow release)
  PAYMENT_RECEIVED: "payment_received",
  ESCROW_HOLD: "escrow_hold", // Funds held in escrow
  ESCROW_RELEASE: "escrow_release",
  FEE: "fee", // Platform fee
  REFUND: "refund",
};

// Online status
const ONLINE_STATUS = {
  ONLINE: "online",
  OFFLINE: "offline",
  AWAY: "away",
};

// Default username for non-logged-in users
const DEFAULT_GUEST_USERNAME = "Alien";

module.exports = {
  USER_TYPES,
  ORDER_STATUS,
  CART_ITEM_STATUS,
  MESSAGE_STATUS,
  TRANSACTION_TYPE,
  ONLINE_STATUS,
  DEFAULT_GUEST_USERNAME,
};
