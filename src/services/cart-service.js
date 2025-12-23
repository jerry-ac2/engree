/**
 * Cart Service
 * Handles cart operations.
 * Clients can add multiple orders to cart and pay all at once.
 * Payments are split to vendors using unique vendor IDs.
 * Cart items grouped by vendor with business names shown.
 * Clients can save to wishlist or delete from cart.
 * Vendors notified when service added to cart/wishlist.
 */

const { supabaseAdmin } = require("../config");
const { CART_ITEM_STATUS } = require("../utils");
const notificationService = require("./notification-service");

/**
 * Get or create cart for a user
 * @param {string} userId - User ID
 * @returns {Object} Cart
 */
const getOrCreateCart = async (userId) => {
  // Try to find existing active cart
  let { data: cart } = await supabaseAdmin
    .from("carts")
    .select("*")
    .eq("user_id", userId)
    .eq("status", "active")
    .single();

  // Create cart if doesn't exist
  if (!cart) {
    const { data: newCart, error } = await supabaseAdmin
      .from("carts")
      .insert({
        user_id: userId,
        status: "active",
      })
      .select()
      .single();

    if (error) {
      throw new Error(error.message);
    }
    cart = newCart;
  }

  return cart;
};

/**
 * Add item to cart
 * @param {string} userId - User ID
 * @param {string} serviceId - Service ID
 * @param {number} quantity - Quantity
 * @param {Object} options - Additional options
 * @returns {Object} Created cart item
 */
const addToCart = async (userId, serviceId, quantity = 1, options = {}) => {
  const cart = await getOrCreateCart(userId);

  // Get service details
  const { data: service, error: serviceError } = await supabaseAdmin
    .from("services")
    .select(
      `
      *,
      vendor_profiles(id, user_id, business_name)
    `
    )
    .eq("id", serviceId)
    .eq("is_active", true)
    .single();

  if (serviceError || !service) {
    throw new Error("Service not found");
  }

  // Check if item already in cart
  const { data: existingItem } = await supabaseAdmin
    .from("cart_items")
    .select("*")
    .eq("cart_id", cart.id)
    .eq("service_id", serviceId)
    .eq("status", CART_ITEM_STATUS.IN_CART)
    .single();

  let cartItem;

  if (existingItem) {
    // Update quantity
    const { data, error } = await supabaseAdmin
      .from("cart_items")
      .update({
        quantity: existingItem.quantity + quantity,
        updated_at: new Date().toISOString(),
      })
      .eq("id", existingItem.id)
      .select()
      .single();

    if (error) throw new Error(error.message);
    cartItem = data;
  } else {
    // Add new item
    const { data, error } = await supabaseAdmin
      .from("cart_items")
      .insert({
        cart_id: cart.id,
        service_id: serviceId,
        vendor_id: service.vendor_profiles.id,
        quantity,
        price_at_add: service.price,
        options,
        status: CART_ITEM_STATUS.IN_CART,
      })
      .select()
      .single();

    if (error) throw new Error(error.message);
    cartItem = data;

    // Notify vendor that service was added to cart
    await notificationService.notifyVendor(
      service.vendor_profiles.user_id,
      "cart_add",
      `Your service "${service.title}" was added to a cart`
    );
  }

  return cartItem;
};

/**
 * Get cart items grouped by vendor
 * @param {string} userId - User ID
 * @returns {Array} Cart items grouped by vendor
 */
const getCartGroupedByVendor = async (userId) => {
  const cart = await getOrCreateCart(userId);

  const { data: items, error } = await supabaseAdmin
    .from("cart_items")
    .select(
      `
      *,
      services(id, title, description, price),
      vendor_profiles(id, business_name, user_id)
    `
    )
    .eq("cart_id", cart.id)
    .eq("status", CART_ITEM_STATUS.IN_CART)
    .order("vendor_id");

  if (error) {
    throw new Error(error.message);
  }

  // Group items by vendor
  const groupedByVendor = {};
  for (const item of items) {
    const vendorId = item.vendor_id;
    if (!groupedByVendor[vendorId]) {
      groupedByVendor[vendorId] = {
        vendorId,
        businessName: item.vendor_profiles.business_name,
        items: [],
        subtotal: 0,
      };
    }
    groupedByVendor[vendorId].items.push(item);
    groupedByVendor[vendorId].subtotal += item.price_at_add * item.quantity;
  }

  return Object.values(groupedByVendor);
};

/**
 * Move item to wishlist
 * @param {string} userId - User ID
 * @param {string} itemId - Cart item ID
 */
const moveToWishlist = async (userId, itemId) => {
  const cart = await getOrCreateCart(userId);

  // Get item to check ownership and notify vendor
  const { data: item, error: getError } = await supabaseAdmin
    .from("cart_items")
    .select(
      `
      *,
      services(title),
      vendor_profiles(user_id)
    `
    )
    .eq("id", itemId)
    .eq("cart_id", cart.id)
    .single();

  if (getError || !item) {
    throw new Error("Cart item not found");
  }

  const { error } = await supabaseAdmin
    .from("cart_items")
    .update({
      status: CART_ITEM_STATUS.IN_WISHLIST,
      updated_at: new Date().toISOString(),
    })
    .eq("id", itemId)
    .eq("cart_id", cart.id);

  if (error) {
    throw new Error(error.message);
  }

  // Notify vendor
  await notificationService.notifyVendor(
    item.vendor_profiles.user_id,
    "wishlist_add",
    `Your service "${item.services.title}" was saved to a wishlist`
  );
};

/**
 * Get wishlist items
 * @param {string} userId - User ID
 * @returns {Array} Wishlist items
 */
const getWishlist = async (userId) => {
  const cart = await getOrCreateCart(userId);

  const { data, error } = await supabaseAdmin
    .from("cart_items")
    .select(
      `
      *,
      services(id, title, description, price),
      vendor_profiles(id, business_name)
    `
    )
    .eq("cart_id", cart.id)
    .eq("status", CART_ITEM_STATUS.IN_WISHLIST);

  if (error) {
    throw new Error(error.message);
  }

  return data;
};

/**
 * Move item from wishlist to cart
 * @param {string} userId - User ID
 * @param {string} itemId - Cart item ID
 */
const moveToCart = async (userId, itemId) => {
  const cart = await getOrCreateCart(userId);

  const { error } = await supabaseAdmin
    .from("cart_items")
    .update({
      status: CART_ITEM_STATUS.IN_CART,
      updated_at: new Date().toISOString(),
    })
    .eq("id", itemId)
    .eq("cart_id", cart.id);

  if (error) {
    throw new Error(error.message);
  }
};

/**
 * Remove item from cart
 * @param {string} userId - User ID
 * @param {string} itemId - Cart item ID
 */
const removeFromCart = async (userId, itemId) => {
  const cart = await getOrCreateCart(userId);

  const { error } = await supabaseAdmin
    .from("cart_items")
    .delete()
    .eq("id", itemId)
    .eq("cart_id", cart.id);

  if (error) {
    throw new Error(error.message);
  }
};

/**
 * Update cart item quantity
 * @param {string} userId - User ID
 * @param {string} itemId - Cart item ID
 * @param {number} quantity - New quantity
 */
const updateItemQuantity = async (userId, itemId, quantity) => {
  const cart = await getOrCreateCart(userId);

  if (quantity < 1) {
    throw new Error("Quantity must be at least 1");
  }

  const { error } = await supabaseAdmin
    .from("cart_items")
    .update({
      quantity,
      updated_at: new Date().toISOString(),
    })
    .eq("id", itemId)
    .eq("cart_id", cart.id);

  if (error) {
    throw new Error(error.message);
  }
};

/**
 * Get cart summary
 * @param {string} userId - User ID
 * @returns {Object} Cart summary
 */
const getCartSummary = async (userId) => {
  const groupedItems = await getCartGroupedByVendor(userId);

  let totalItems = 0;
  let totalAmount = 0;

  for (const vendor of groupedItems) {
    for (const item of vendor.items) {
      totalItems += item.quantity;
    }
    totalAmount += vendor.subtotal;
  }

  return {
    vendors: groupedItems.length,
    totalItems,
    totalAmount,
    itemsByVendor: groupedItems,
  };
};

/**
 * Clear cart after successful checkout
 * @param {string} userId - User ID
 */
const clearCart = async (userId) => {
  const cart = await getOrCreateCart(userId);

  const { error } = await supabaseAdmin
    .from("cart_items")
    .delete()
    .eq("cart_id", cart.id)
    .eq("status", CART_ITEM_STATUS.IN_CART);

  if (error) {
    throw new Error(error.message);
  }
};

module.exports = {
  getOrCreateCart,
  addToCart,
  getCartGroupedByVendor,
  moveToWishlist,
  getWishlist,
  moveToCart,
  removeFromCart,
  updateItemQuantity,
  getCartSummary,
  clearCart,
};
