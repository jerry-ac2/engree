/**
 * Routes Index
 * Central route configuration and API documentation.
 * Exports all route modules.
 */

const express = require("express");
const router = express.Router();

// Import route modules
const authRoutes = require("./auth-routes");
const vendorRoutes = require("./vendor-routes");
const walletRoutes = require("./wallet-routes");
const cartRoutes = require("./cart-routes");
const wishlistRoutes = require("./wishlist-routes");
const orderRoutes = require("./order-routes");
const messengerRoutes = require("./messenger-routes");
const notificationRoutes = require("./notification-routes");

// API health check endpoint
router.get("/health", (req, res) => {
  res.json({
    success: true,
    message: "Engree API is running",
    timestamp: new Date().toISOString(),
    version: "1.0.0",
  });
});

// Mount routes
// Auth routes are mounted at root level for /clients and /vendors paths
router.use("/", authRoutes);

// Feature routes
router.use("/vendors", vendorRoutes);
router.use("/wallet", walletRoutes);
router.use("/cart", cartRoutes);
router.use("/wishlist", wishlistRoutes);
router.use("/orders", orderRoutes);
router.use("/messages", messengerRoutes);
router.use("/notifications", notificationRoutes);

module.exports = router;
