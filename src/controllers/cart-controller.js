/**
 * Cart Controller
 * Handles HTTP requests for cart endpoints.
 * Clients can add multiple orders to cart and pay all at once.
 * Cart items grouped by vendor with business names shown.
 */

const { cartService } = require("../services");
const { sendSuccess, sendCreated } = require("../utils");
const { asyncHandler } = require("../middleware");

/**
 * GET /cart
 * Get current user's cart grouped by vendor
 */
const getCart = asyncHandler(async (req, res) => {
  const userId = req.user.id;

  const cartSummary = await cartService.getCartSummary(userId);
  return sendSuccess(res, cartSummary);
});

/**
 * POST /cart/items
 * Add item to cart
 */
const addToCart = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const { serviceId, quantity, options } = req.body;

  const item = await cartService.addToCart(
    userId,
    serviceId,
    quantity,
    options
  );
  return sendCreated(res, item, "Item added to cart");
});

/**
 * PUT /cart/items/:itemId
 * Update cart item quantity
 */
const updateCartItem = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const { itemId } = req.params;
  const { quantity } = req.body;

  await cartService.updateItemQuantity(userId, itemId, quantity);
  return sendSuccess(res, null, "Cart item updated");
});

/**
 * DELETE /cart/items/:itemId
 * Remove item from cart
 */
const removeFromCart = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const { itemId } = req.params;

  await cartService.removeFromCart(userId, itemId);
  return sendSuccess(res, null, "Item removed from cart");
});

/**
 * POST /cart/items/:itemId/wishlist
 * Move item to wishlist
 */
const moveToWishlist = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const { itemId } = req.params;

  await cartService.moveToWishlist(userId, itemId);
  return sendSuccess(res, null, "Item moved to wishlist");
});

/**
 * GET /wishlist
 * Get user's wishlist
 */
const getWishlist = asyncHandler(async (req, res) => {
  const userId = req.user.id;

  const wishlist = await cartService.getWishlist(userId);
  return sendSuccess(res, wishlist);
});

/**
 * POST /wishlist/items/:itemId/cart
 * Move item from wishlist to cart
 */
const moveToCart = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const { itemId } = req.params;

  await cartService.moveToCart(userId, itemId);
  return sendSuccess(res, null, "Item moved to cart");
});

module.exports = {
  getCart,
  addToCart,
  updateCartItem,
  removeFromCart,
  moveToWishlist,
  getWishlist,
  moveToCart,
};
