/**
 * Wallet Routes
 * Routes for wallet and payment card management.
 * All routes require authentication.
 */

const express = require("express");
const router = express.Router();
const { walletController } = require("../controllers");
const {
  requireAuth,
  paymentRateLimiter,
  addCardRules,
  depositRules,
  validate,
  uuidParamRules,
} = require("../middleware");

// All wallet routes require authentication
router.use(requireAuth);

/**
 * POST /wallet
 * Create a new wallet for current user
 */
router.post("/", walletController.createWallet);

/**
 * GET /wallet
 * Get current user's wallet balance
 */
router.get("/", walletController.getWallet);

/**
 * POST /wallet/cards
 * Add a payment card to wallet
 */
router.post("/cards", addCardRules, validate, walletController.addCard);

/**
 * GET /wallet/cards
 * Get all linked payment cards
 */
router.get("/cards", walletController.getCards);

/**
 * DELETE /wallet/cards/:cardId
 * Remove a payment card
 */
router.delete(
  "/cards/:cardId",
  uuidParamRules("cardId"),
  validate,
  walletController.removeCard
);

/**
 * POST /wallet/deposit
 * Deposit funds into wallet
 */
router.post(
  "/deposit",
  paymentRateLimiter,
  depositRules,
  validate,
  walletController.deposit
);

/**
 * GET /wallet/transactions
 * Get wallet transaction history
 */
router.get("/transactions", walletController.getTransactions);

module.exports = router;
