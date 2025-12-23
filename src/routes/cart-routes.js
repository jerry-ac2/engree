/**
 * Cart Routes
 * Routes for cart and wishlist management.
 * All routes require authentication.
 */

const express = require("express");
const router = express.Router();
const { cartController } = require("../controllers");
const {
  requireAuth,
  addToCartRules,
  cartItemIdRules,
  validate,
} = require("../middleware");

// All cart routes require authentication
router.use(requireAuth);

/**
 * GET /cart
 * Get current user's cart grouped by vendor
 */
router.get("/", cartController.getCart);

/**
 * POST /cart/items
 * Add item to cart
 */
router.post("/items", addToCartRules, validate, cartController.addToCart);

/**
 * PUT /cart/items/:itemId
 * Update cart item quantity
 */
router.put(
  "/items/:itemId",
  cartItemIdRules,
  validate,
  cartController.updateCartItem
);

/**
 * DELETE /cart/items/:itemId
 * Remove item from cart
 */
router.delete(
  "/items/:itemId",
  cartItemIdRules,
  validate,
  cartController.removeFromCart
);

/**
 * POST /cart/items/:itemId/wishlist
 * Move cart item to wishlist
 */
router.post(
  "/items/:itemId/wishlist",
  cartItemIdRules,
  validate,
  cartController.moveToWishlist
);

module.exports = router;
