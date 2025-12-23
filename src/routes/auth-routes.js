/**
 * Authentication Routes
 * Routes for client and vendor authentication.
 * /clients/login, /clients/register
 * /vendors/login, /vendors/register
 */

const express = require("express");
const router = express.Router();
const { authController } = require("../controllers");
const {
  requireAuth,
  authRateLimiter,
  loginRules,
  registerRules,
  validate,
} = require("../middleware");

// ==================== Client Routes ====================

/**
 * POST /clients/register
 * Register a new client account
 */
router.post(
  "/clients/register",
  authRateLimiter,
  registerRules,
  validate,
  authController.registerClient
);

/**
 * POST /clients/login
 * Login with client credentials
 */
router.post(
  "/clients/login",
  authRateLimiter,
  loginRules,
  validate,
  authController.loginClient
);

// ==================== Vendor Routes ====================

/**
 * POST /vendors/register
 * Register a new vendor account
 */
router.post(
  "/vendors/register",
  authRateLimiter,
  registerRules,
  validate,
  authController.registerVendor
);

/**
 * POST /vendors/login
 * Login with vendor credentials
 */
router.post(
  "/vendors/login",
  authRateLimiter,
  loginRules,
  validate,
  authController.loginVendor
);

// ==================== General Auth Routes ====================

/**
 * POST /auth/logout
 * Logout current user
 */
router.post("/auth/logout", requireAuth, authController.logout);

/**
 * GET /auth/profile
 * Get current user's profile
 */
router.get("/auth/profile", requireAuth, authController.getProfile);

/**
 * PUT /auth/profile
 * Update current user's profile
 */
router.put("/auth/profile", requireAuth, authController.updateProfile);

/**
 * POST /auth/refresh
 * Refresh access token
 */
router.post("/auth/refresh", authController.refreshToken);

module.exports = router;
