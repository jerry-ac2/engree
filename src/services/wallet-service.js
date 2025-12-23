/**
 * Wallet Service
 * Handles wallet and payment operations.
 * Implements escrow-style payment holding until order completion is confirmed.
 * 10% of each vendor price goes to Engreene's wallet.
 */

const { supabaseAdmin, environment } = require("../config");
const { TRANSACTION_TYPE } = require("../utils");

/**
 * Create a wallet for a user
 * @param {string} userId - User ID
 * @returns {Object} Created wallet
 */
const createWallet = async (userId) => {
  // Check if wallet already exists
  const { data: existing } = await supabaseAdmin
    .from("wallets")
    .select("id")
    .eq("user_id", userId)
    .single();

  if (existing) {
    throw new Error("Wallet already exists for this user");
  }

  const { data, error } = await supabaseAdmin
    .from("wallets")
    .insert({
      user_id: userId,
      balance: 0,
      escrow_balance: 0,
    })
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data;
};

/**
 * Get wallet by user ID
 * @param {string} userId - User ID
 * @returns {Object} Wallet data
 */
const getWalletByUserId = async (userId) => {
  const { data, error } = await supabaseAdmin
    .from("wallets")
    .select("*")
    .eq("user_id", userId)
    .single();

  if (error) {
    throw new Error("Wallet not found");
  }

  return data;
};

/**
 * Add a card to user's wallet
 * @param {string} userId - User ID
 * @param {Object} cardData - Card token and info
 * @returns {Object} Created card record
 */
const addCard = async (userId, cardData) => {
  // Get user's wallet
  const wallet = await getWalletByUserId(userId);

  const { data, error } = await supabaseAdmin
    .from("payment_cards")
    .insert({
      wallet_id: wallet.id,
      card_token: cardData.cardToken, // Tokenized card from payment provider
      last_four_digits: cardData.lastFourDigits,
      card_type: cardData.cardType,
      is_default: cardData.isDefault || false,
    })
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data;
};

/**
 * Get user's linked cards
 * @param {string} userId - User ID
 * @returns {Array} List of cards
 */
const getUserCards = async (userId) => {
  const wallet = await getWalletByUserId(userId);

  const { data, error } = await supabaseAdmin
    .from("payment_cards")
    .select("id, last_four_digits, card_type, is_default, created_at")
    .eq("wallet_id", wallet.id)
    .order("is_default", { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  return data;
};

/**
 * Remove a card from wallet
 * @param {string} userId - User ID
 * @param {string} cardId - Card ID
 */
const removeCard = async (userId, cardId) => {
  const wallet = await getWalletByUserId(userId);

  const { error } = await supabaseAdmin
    .from("payment_cards")
    .delete()
    .eq("id", cardId)
    .eq("wallet_id", wallet.id);

  if (error) {
    throw new Error(error.message);
  }
};

/**
 * Deposit funds into wallet
 * @param {string} userId - User ID
 * @param {number} amount - Amount to deposit
 * @param {string} cardId - Card ID to charge
 * @returns {Object} Updated wallet and transaction
 */
const depositFunds = async (userId, amount, cardId) => {
  const wallet = await getWalletByUserId(userId);

  // In production, this would integrate with payment provider to charge the card
  // For now, we simulate a successful charge

  // Update wallet balance
  const { data: updatedWallet, error: walletError } = await supabaseAdmin
    .from("wallets")
    .update({
      balance: wallet.balance + amount,
      updated_at: new Date().toISOString(),
    })
    .eq("id", wallet.id)
    .select()
    .single();

  if (walletError) {
    throw new Error(walletError.message);
  }

  // Create transaction record
  const { data: transaction, error: txError } = await supabaseAdmin
    .from("wallet_transactions")
    .insert({
      wallet_id: wallet.id,
      type: TRANSACTION_TYPE.DEPOSIT,
      amount,
      description: "Wallet deposit",
    })
    .select()
    .single();

  if (txError) {
    throw new Error(txError.message);
  }

  return { wallet: updatedWallet, transaction };
};

/**
 * Hold funds in escrow for an order
 * @param {string} userId - User ID (payer)
 * @param {number} amount - Amount to hold
 * @param {string} orderId - Order ID
 * @returns {Object} Updated wallet
 */
const holdInEscrow = async (userId, amount, orderId) => {
  const wallet = await getWalletByUserId(userId);

  if (wallet.balance < amount) {
    throw new Error("Insufficient wallet balance");
  }

  // Move funds from balance to escrow
  const { data: updatedWallet, error } = await supabaseAdmin
    .from("wallets")
    .update({
      balance: wallet.balance - amount,
      escrow_balance: wallet.escrow_balance + amount,
      updated_at: new Date().toISOString(),
    })
    .eq("id", wallet.id)
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }

  // Create escrow hold transaction
  await supabaseAdmin.from("wallet_transactions").insert({
    wallet_id: wallet.id,
    type: TRANSACTION_TYPE.ESCROW_HOLD,
    amount,
    related_order_id: orderId,
    description: `Escrow hold for order ${orderId}`,
  });

  return updatedWallet;
};

/**
 * Release escrow funds to vendor after order confirmation
 * Splits payment: 90% to vendor, 10% to Engreene platform
 * @param {string} orderId - Order ID
 * @param {string} clientUserId - Client user ID
 * @param {string} vendorUserId - Vendor user ID
 * @param {number} amount - Total escrow amount
 */
const releaseEscrow = async (orderId, clientUserId, vendorUserId, amount) => {
  // Calculate platform fee (10%)
  const platformFeePercentage = environment.platform.feePercentage;
  const platformFee = (amount * platformFeePercentage) / 100;
  const vendorAmount = amount - platformFee;

  // Get wallets
  const clientWallet = await getWalletByUserId(clientUserId);
  const vendorWallet = await getWalletByUserId(vendorUserId);

  // Release escrow from client wallet
  await supabaseAdmin
    .from("wallets")
    .update({
      escrow_balance: clientWallet.escrow_balance - amount,
      updated_at: new Date().toISOString(),
    })
    .eq("id", clientWallet.id);

  // Credit vendor wallet (90%)
  await supabaseAdmin
    .from("wallets")
    .update({
      balance: vendorWallet.balance + vendorAmount,
      updated_at: new Date().toISOString(),
    })
    .eq("id", vendorWallet.id);

  // Create transaction records
  // Client escrow release
  await supabaseAdmin.from("wallet_transactions").insert({
    wallet_id: clientWallet.id,
    type: TRANSACTION_TYPE.ESCROW_RELEASE,
    amount,
    related_order_id: orderId,
    description: `Escrow released for order ${orderId}`,
  });

  // Vendor payment received
  await supabaseAdmin.from("wallet_transactions").insert({
    wallet_id: vendorWallet.id,
    type: TRANSACTION_TYPE.PAYMENT_RECEIVED,
    amount: vendorAmount,
    related_order_id: orderId,
    description: `Payment received for order ${orderId}`,
  });

  // Platform fee to Engreene wallet (if configured)
  if (environment.platform.walletId) {
    const { data: platformWallet } = await supabaseAdmin
      .from("wallets")
      .select("*")
      .eq("id", environment.platform.walletId)
      .single();

    if (platformWallet) {
      await supabaseAdmin
        .from("wallets")
        .update({
          balance: platformWallet.balance + platformFee,
          updated_at: new Date().toISOString(),
        })
        .eq("id", platformWallet.id);

      await supabaseAdmin.from("wallet_transactions").insert({
        wallet_id: platformWallet.id,
        type: TRANSACTION_TYPE.FEE,
        amount: platformFee,
        related_order_id: orderId,
        description: `Platform fee for order ${orderId}`,
      });
    }
  }

  return { vendorAmount, platformFee };
};

/**
 * Refund escrow funds to client
 * @param {string} orderId - Order ID
 * @param {string} clientUserId - Client user ID
 * @param {number} amount - Amount to refund
 */
const refundEscrow = async (orderId, clientUserId, amount) => {
  const clientWallet = await getWalletByUserId(clientUserId);

  // Move funds from escrow back to balance
  await supabaseAdmin
    .from("wallets")
    .update({
      balance: clientWallet.balance + amount,
      escrow_balance: clientWallet.escrow_balance - amount,
      updated_at: new Date().toISOString(),
    })
    .eq("id", clientWallet.id);

  // Create refund transaction
  await supabaseAdmin.from("wallet_transactions").insert({
    wallet_id: clientWallet.id,
    type: TRANSACTION_TYPE.REFUND,
    amount,
    related_order_id: orderId,
    description: `Refund for cancelled order ${orderId}`,
  });
};

/**
 * Get wallet transaction history
 * @param {string} userId - User ID
 * @param {Object} options - Query options
 * @returns {Array} List of transactions
 */
const getTransactionHistory = async (userId, options = {}) => {
  const { limit = 20, offset = 0 } = options;
  const wallet = await getWalletByUserId(userId);

  const { data, error } = await supabaseAdmin
    .from("wallet_transactions")
    .select("*")
    .eq("wallet_id", wallet.id)
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) {
    throw new Error(error.message);
  }

  return data;
};

module.exports = {
  createWallet,
  getWalletByUserId,
  addCard,
  getUserCards,
  removeCard,
  depositFunds,
  holdInEscrow,
  releaseEscrow,
  refundEscrow,
  getTransactionHistory,
};
