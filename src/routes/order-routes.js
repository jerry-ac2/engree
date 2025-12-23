/**
 * Order Routes
 * Routes for order management.
 * Checkout requires login (payment requires login as per spec).
 */

const express = require("express");
const router = express.Router();
const { orderController } = require("../controllers");
const {
  requireAuth,
  requireClient,
  requireVendor,
  paymentRateLimiter,
  orderIdRules,
  validate,
} = require("../middleware");

// ==================== Client Order Routes ====================

/**
 * POST /orders/checkout
 * Create orders from cart (checkout)
 * Requires login - clients must log in before payments
 */
router.post(
  "/checkout",
  requireClient,
  paymentRateLimiter,
  orderController.checkout
);

/**
 * GET /orders
 * Get client's orders
 */
router.get("/", requireAuth, orderController.getClientOrders);

/**
 * GET /orders/:orderId
 * Get order details
 */
router.get(
  "/:orderId",
  requireAuth,
  orderIdRules,
  validate,
  orderController.getOrder
);

/**
 * POST /orders/:orderId/confirm
 * Confirm order completion (client action)
 * Releases escrow funds to vendor
 */
router.post(
  "/:orderId/confirm",
  requireClient,
  orderIdRules,
  validate,
  orderController.confirmOrder
);

/**
 * POST /orders/:orderId/cancel
 * Cancel an order (refunds to client)
 */
router.post(
  "/:orderId/cancel",
  requireAuth,
  orderIdRules,
  validate,
  orderController.cancelOrder
);

// ==================== Vendor Order Routes ====================

/**
 * GET /vendors/orders
 * Get vendor's orders
 * Note: This route is defined here but also exposed in vendor routes for clarity
 */
router.get("/vendor/list", requireVendor, orderController.getVendorOrders);

/**
 * PUT /orders/:orderId/status
 * Update order status (vendor action)
 */
router.put(
  "/:orderId/status",
  requireVendor,
  orderIdRules,
  validate,
  orderController.updateOrderStatus
);

module.exports = router;
