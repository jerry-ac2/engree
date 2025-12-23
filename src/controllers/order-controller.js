/**
 * Order Controller
 * Handles HTTP requests for order endpoints.
 * Payments held in escrow until completion confirmed by both client and vendor.
 */

const { orderService } = require("../services");
const { sendSuccess, sendCreated } = require("../utils");
const { asyncHandler } = require("../middleware");

/**
 * POST /orders/checkout
 * Create orders from cart (checkout)
 * Requires client login (payment requires login)
 */
const checkout = asyncHandler(async (req, res) => {
  const userId = req.user.id;

  const orders = await orderService.createOrdersFromCart(userId);
  return sendCreated(res, orders, "Orders created successfully");
});

/**
 * GET /orders
 * Get client's orders
 */
const getClientOrders = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const { limit, offset, status } = req.query;

  const orders = await orderService.getClientOrders(userId, {
    limit: parseInt(limit, 10) || 20,
    offset: parseInt(offset, 10) || 0,
    status,
  });

  return sendSuccess(res, orders);
});

/**
 * GET /orders/:orderId
 * Get order by ID
 */
const getOrder = asyncHandler(async (req, res) => {
  const { orderId } = req.params;

  const order = await orderService.getOrderById(orderId);

  // Check authorization
  const userId = req.user.id;
  if (
    order.client_user_id !== userId &&
    order.vendor_profiles.user_id !== userId
  ) {
    return sendError(res, "Not authorized to view this order", 403);
  }

  return sendSuccess(res, order);
});

/**
 * GET /vendors/orders
 * Get vendor's orders
 */
const getVendorOrders = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const { limit, offset, status } = req.query;

  // Get vendor profile ID
  const { vendorService } = require("../services");
  const profile = await vendorService.getVendorProfile(userId);

  const orders = await orderService.getVendorOrders(profile.id, {
    limit: parseInt(limit, 10) || 20,
    offset: parseInt(offset, 10) || 0,
    status,
  });

  return sendSuccess(res, orders);
});

/**
 * PUT /vendors/orders/:orderId/status
 * Update order status (vendor action)
 */
const updateOrderStatus = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const { orderId } = req.params;
  const { status } = req.body;

  // Get vendor profile ID
  const { vendorService } = require("../services");
  const profile = await vendorService.getVendorProfile(userId);

  await orderService.updateOrderStatus(orderId, profile.id, status);
  return sendSuccess(res, null, "Order status updated");
});

/**
 * POST /orders/:orderId/confirm
 * Confirm order completion (client action)
 * Releases escrow funds to vendor
 */
const confirmOrder = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const { orderId } = req.params;

  const result = await orderService.confirmOrderCompletion(orderId, userId);
  return sendSuccess(
    res,
    result,
    "Order confirmed, payment released to vendor"
  );
});

/**
 * POST /orders/:orderId/cancel
 * Cancel an order
 */
const cancelOrder = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const { orderId } = req.params;
  const { reason } = req.body;

  await orderService.cancelOrder(orderId, userId, reason);
  return sendSuccess(res, null, "Order cancelled, funds refunded");
});

module.exports = {
  checkout,
  getClientOrders,
  getOrder,
  getVendorOrders,
  updateOrderStatus,
  confirmOrder,
  cancelOrder,
};
