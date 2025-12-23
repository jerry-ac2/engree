/**
 * Authentication Controller
 * Handles HTTP requests for authentication endpoints.
 * Clients and vendors can log in.
 * Vendors required to log in for profile access.
 * Clients not required to log in for browsing, but must log in before payments.
 */

const { authService } = require("../services");
const { sendSuccess, sendCreated, sendError } = require("../utils");
const { asyncHandler } = require("../middleware");

/**
 * POST /clients/register
 * Register a new client
 */
const registerClient = asyncHandler(async (req, res) => {
  const { email, password, username } = req.body;

  const result = await authService.registerUser({
    email,
    password,
    userType: "client",
    username,
  });

  return sendCreated(res, result, "Client registered successfully");
});

/**
 * POST /vendors/register
 * Register a new vendor
 */
const registerVendor = asyncHandler(async (req, res) => {
  const { email, password, username } = req.body;

  const result = await authService.registerUser({
    email,
    password,
    userType: "vendor",
    username,
  });

  return sendCreated(res, result, "Vendor registered successfully");
});

/**
 * POST /clients/login
 * Login a client
 */
const loginClient = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const result = await authService.loginUser(email, password);

  // Verify user is a client
  if (result.profile.user_type !== "client") {
    return sendError(res, "Invalid credentials for client login", 401);
  }

  return sendSuccess(res, result, "Client logged in successfully");
});

/**
 * POST /vendors/login
 * Login a vendor
 */
const loginVendor = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const result = await authService.loginUser(email, password);

  // Verify user is a vendor
  if (result.profile.user_type !== "vendor") {
    return sendError(res, "Invalid credentials for vendor login", 401);
  }

  return sendSuccess(res, result, "Vendor logged in successfully");
});

/**
 * POST /auth/logout
 * Logout current user
 */
const logout = asyncHandler(async (req, res) => {
  const result = await authService.logoutUser();
  return sendSuccess(res, result, "Logged out successfully");
});

/**
 * GET /auth/profile
 * Get current user profile
 */
const getProfile = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const profile = await authService.getUserById(userId);
  return sendSuccess(res, profile);
});

/**
 * PUT /auth/profile
 * Update current user profile
 */
const updateProfile = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const { username } = req.body;

  const profile = await authService.updateUserProfile(userId, { username });
  return sendSuccess(res, profile, "Profile updated successfully");
});

/**
 * POST /auth/refresh
 * Refresh access token
 */
const refreshToken = asyncHandler(async (req, res) => {
  const { refreshToken } = req.body;

  if (!refreshToken) {
    return sendError(res, "Refresh token is required", 400);
  }

  const result = await authService.refreshSession(refreshToken);
  return sendSuccess(res, result, "Token refreshed successfully");
});

module.exports = {
  registerClient,
  registerVendor,
  loginClient,
  loginVendor,
  logout,
  getProfile,
  updateProfile,
  refreshToken,
};
