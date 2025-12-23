/**
 * Wallet Controller
 * Handles HTTP requests for wallet and payment endpoints.
 * Clients and vendors can create wallets and link cards.
 * Payments held in escrow until order completion confirmed.
 */

const { walletService } = require("../services");
const { sendSuccess, sendCreated, sendError } = require("../utils");
const { asyncHandler } = require("../middleware");

/**
 * POST /wallet
 * Create a wallet for the current user
 */
const createWallet = asyncHandler(async (req, res) => {
  const userId = req.user.id;

  const wallet = await walletService.createWallet(userId);
  return sendCreated(res, wallet, "Wallet created successfully");
});

/**
 * GET /wallet
 * Get current user's wallet
 */
const getWallet = asyncHandler(async (req, res) => {
  const userId = req.user.id;

  const wallet = await walletService.getWalletByUserId(userId);
  return sendSuccess(res, wallet);
});

/**
 * POST /wallet/cards
 * Add a card to wallet
 */
const addCard = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const cardData = req.body;

  const card = await walletService.addCard(userId, cardData);
  return sendCreated(res, card, "Card added successfully");
});

/**
 * GET /wallet/cards
 * Get user's linked cards
 */
const getCards = asyncHandler(async (req, res) => {
  const userId = req.user.id;

  const cards = await walletService.getUserCards(userId);
  return sendSuccess(res, cards);
});

/**
 * DELETE /wallet/cards/:cardId
 * Remove a card from wallet
 */
const removeCard = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const { cardId } = req.params;

  await walletService.removeCard(userId, cardId);
  return sendSuccess(res, null, "Card removed successfully");
});

/**
 * POST /wallet/deposit
 * Deposit funds into wallet
 */
const deposit = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const { amount, cardId } = req.body;

  const result = await walletService.depositFunds(userId, amount, cardId);
  return sendSuccess(res, result, "Deposit successful");
});

/**
 * GET /wallet/transactions
 * Get wallet transaction history
 */
const getTransactions = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const { limit, offset } = req.query;

  const transactions = await walletService.getTransactionHistory(userId, {
    limit: parseInt(limit, 10) || 20,
    offset: parseInt(offset, 10) || 0,
  });

  return sendSuccess(res, transactions);
});

module.exports = {
  createWallet,
  getWallet,
  addCard,
  getCards,
  removeCard,
  deposit,
  getTransactions,
};
