/**
 * Wishlist Routes
 * Routes for wishlist management.
 * All routes require authentication.
 */

const express = require("express");
const router = express.Router();
const { cartController } = require("../controllers");
const { requireAuth, cartItemIdRules, validate } = require("../middleware");

// All wishlist routes require authentication
router.use(requireAuth);

/**
 * GET /wishlist
 * Get current user's wishlist
 */
router.get("/", cartController.getWishlist);

/**
 * POST /wishlist/items/:itemId/cart
 * Move wishlist item back to cart
 */
router.post(
  "/items/:itemId/cart",
  cartItemIdRules,
  validate,
  cartController.moveToCart
);

module.exports = router;
