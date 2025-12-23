/**
 * Order Service
 * Handles order creation and management.
 * Payments held in escrow until completion confirmed by both client and vendor.
 */

const { supabaseAdmin, environment } = require("../config");
const { ORDER_STATUS } = require("../utils");
const walletService = require("./wallet-service");
const cartService = require("./cart-service");
const notificationService = require("./notification-service");

/**
 * Create orders from cart (checkout)
 * Creates separate orders for each vendor
 * @param {string} userId - Client user ID
 * @returns {Array} Created orders
 */
const createOrdersFromCart = async (userId) => {
  // Get cart summary grouped by vendor
  const cartSummary = await cartService.getCartSummary(userId);

  if (cartSummary.totalItems === 0) {
    throw new Error("Cart is empty");
  }

  // Check wallet balance
  const wallet = await walletService.getWalletByUserId(userId);
  if (wallet.balance < cartSummary.totalAmount) {
    throw new Error("Insufficient wallet balance");
  }

  const createdOrders = [];

  // Create an order for each vendor's items
  for (const vendorGroup of cartSummary.itemsByVendor) {
    // Create order
    const { data: order, error: orderError } = await supabaseAdmin
      .from("orders")
      .insert({
        client_user_id: userId,
        vendor_id: vendorGroup.vendorId,
        total_amount: vendorGroup.subtotal,
        status: ORDER_STATUS.PENDING,
      })
      .select()
      .single();

    if (orderError) {
      throw new Error(orderError.message);
    }

    // Create order items
    for (const item of vendorGroup.items) {
      await supabaseAdmin.from("order_items").insert({
        order_id: order.id,
        service_id: item.service_id,
        quantity: item.quantity,
        price: item.price_at_add,
        options: item.options,
      });
    }

    // Hold funds in escrow
    await walletService.holdInEscrow(userId, vendorGroup.subtotal, order.id);

    // Update order status to PAID
    await supabaseAdmin
      .from("orders")
      .update({ status: ORDER_STATUS.PAID })
      .eq("id", order.id);

    // Get vendor user ID for notification
    const { data: vendorProfile } = await supabaseAdmin
      .from("vendor_profiles")
      .select("user_id")
      .eq("id", vendorGroup.vendorId)
      .single();

    // Notify vendor of new order
    if (vendorProfile) {
      await notificationService.notifyVendor(
        vendorProfile.user_id,
        "new_order",
        `You have a new order #${order.id.slice(0, 8)} worth $${
          vendorGroup.subtotal
        }`
      );
    }

    createdOrders.push(order);
  }

  // Clear the cart after successful checkout
  await cartService.clearCart(userId);

  return createdOrders;
};

/**
 * Get order by ID
 * @param {string} orderId - Order ID
 * @returns {Object} Order with items
 */
const getOrderById = async (orderId) => {
  const { data, error } = await supabaseAdmin
    .from("orders")
    .select(
      `
      *,
      order_items(
        *,
        services(title, description)
      ),
      vendor_profiles(business_name, user_id)
    `
    )
    .eq("id", orderId)
    .single();

  if (error) {
    throw new Error("Order not found");
  }

  return data;
};

/**
 * Get client's orders
 * @param {string} userId - Client user ID
 * @param {Object} options - Query options
 * @returns {Array} List of orders
 */
const getClientOrders = async (userId, options = {}) => {
  const { limit = 20, offset = 0, status } = options;

  let query = supabaseAdmin
    .from("orders")
    .select(
      `
      *,
      vendor_profiles(business_name)
    `
    )
    .eq("client_user_id", userId)
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (status) {
    query = query.eq("status", status);
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(error.message);
  }

  return data;
};

/**
 * Get vendor's orders
 * @param {string} vendorId - Vendor profile ID
 * @param {Object} options - Query options
 * @returns {Array} List of orders
 */
const getVendorOrders = async (vendorId, options = {}) => {
  const { limit = 20, offset = 0, status } = options;

  let query = supabaseAdmin
    .from("orders")
    .select(
      `
      *,
      order_items(*),
      users!orders_client_user_id_fkey(username)
    `
    )
    .eq("vendor_id", vendorId)
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (status) {
    query = query.eq("status", status);
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(error.message);
  }

  return data;
};

/**
 * Update order status (vendor action)
 * @param {string} orderId - Order ID
 * @param {string} vendorId - Vendor profile ID
 * @param {string} newStatus - New status
 */
const updateOrderStatus = async (orderId, vendorId, newStatus) => {
  // Verify vendor owns the order
  const order = await getOrderById(orderId);

  if (order.vendor_id !== vendorId) {
    throw new Error("Not authorized to update this order");
  }

  // Validate status transition
  const validTransitions = {
    [ORDER_STATUS.PAID]: [ORDER_STATUS.IN_PROGRESS, ORDER_STATUS.CANCELLED],
    [ORDER_STATUS.IN_PROGRESS]: [ORDER_STATUS.COMPLETED],
  };

  if (!validTransitions[order.status]?.includes(newStatus)) {
    throw new Error(`Cannot transition from ${order.status} to ${newStatus}`);
  }

  const { error } = await supabaseAdmin
    .from("orders")
    .update({
      status: newStatus,
      updated_at: new Date().toISOString(),
    })
    .eq("id", orderId);

  if (error) {
    throw new Error(error.message);
  }

  // Notify client of status change
  await notificationService.notifyUser(
    order.client_user_id,
    "order_status",
    `Your order #${orderId.slice(0, 8)} is now ${newStatus}`
  );
};

/**
 * Confirm order completion (client action)
 * Releases escrow funds to vendor
 * @param {string} orderId - Order ID
 * @param {string} clientUserId - Client user ID
 */
const confirmOrderCompletion = async (orderId, clientUserId) => {
  const order = await getOrderById(orderId);

  if (order.client_user_id !== clientUserId) {
    throw new Error("Not authorized to confirm this order");
  }

  if (order.status !== ORDER_STATUS.COMPLETED) {
    throw new Error("Order must be marked as completed by vendor first");
  }

  // Get vendor user ID
  const vendorUserId = order.vendor_profiles.user_id;

  // Release escrow funds
  const paymentDetails = await walletService.releaseEscrow(
    orderId,
    clientUserId,
    vendorUserId,
    order.total_amount
  );

  // Update order status to CONFIRMED
  await supabaseAdmin
    .from("orders")
    .update({
      status: ORDER_STATUS.CONFIRMED,
      confirmed_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", orderId);

  // Notify vendor of payment
  await notificationService.notifyVendor(
    vendorUserId,
    "payment_received",
    `Payment of $${
      paymentDetails.vendorAmount
    } received for order #${orderId.slice(0, 8)}`
  );

  return paymentDetails;
};

/**
 * Cancel order
 * @param {string} orderId - Order ID
 * @param {string} userId - User ID (client or vendor)
 * @param {string} reason - Cancellation reason
 */
const cancelOrder = async (orderId, userId, reason) => {
  const order = await getOrderById(orderId);

  // Check authorization
  const isClient = order.client_user_id === userId;
  const isVendor = order.vendor_profiles.user_id === userId;

  if (!isClient && !isVendor) {
    throw new Error("Not authorized to cancel this order");
  }

  // Can only cancel if in PAID status
  if (order.status !== ORDER_STATUS.PAID) {
    throw new Error("Order cannot be cancelled in current status");
  }

  // Refund escrow to client
  await walletService.refundEscrow(
    orderId,
    order.client_user_id,
    order.total_amount
  );

  // Update order status
  await supabaseAdmin
    .from("orders")
    .update({
      status: ORDER_STATUS.CANCELLED,
      cancellation_reason: reason,
      cancelled_by: userId,
      updated_at: new Date().toISOString(),
    })
    .eq("id", orderId);

  // Notify the other party
  const notifyUserId = isClient
    ? order.vendor_profiles.user_id
    : order.client_user_id;
  await notificationService.notifyUser(
    notifyUserId,
    "order_cancelled",
    `Order #${orderId.slice(0, 8)} has been cancelled`
  );
};

module.exports = {
  createOrdersFromCart,
  getOrderById,
  getClientOrders,
  getVendorOrders,
  updateOrderStatus,
  confirmOrderCompletion,
  cancelOrder,
};
