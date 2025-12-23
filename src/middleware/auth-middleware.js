/**
 * Authentication Middleware
 * Handles user authentication using Supabase Auth.
 * Provides different levels of auth requirements:
 * - Required: User must be logged in
 * - Optional: User info attached if logged in, but not required
 * - Vendor Only: Must be logged in and be a vendor
 */

const { supabasePublic, supabaseAdmin } = require("../config");
const { sendUnauthorized, sendForbidden } = require("../utils");

/**
 * Extract and verify the JWT token from the Authorization header
 * @param {string} authHeader - Authorization header value
 * @returns {Object|null} User data or null if invalid
 */
const verifyToken = async (authHeader) => {
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return null;
  }

  const token = authHeader.split(" ")[1];

  try {
    // Verify the token with Supabase
    const {
      data: { user },
      error,
    } = await supabaseAdmin.auth.getUser(token);

    if (error || !user) {
      return null;
    }

    // Get additional user profile data
    const { data: profile } = await supabaseAdmin
      .from("users")
      .select("*")
      .eq("id", user.id)
      .single();

    return {
      ...user,
      profile,
    };
  } catch (err) {
    console.error("Token verification error:", err);
    return null;
  }
};

/**
 * Middleware: Require authentication
 * User must be logged in to access the route
 */
const requireAuth = async (req, res, next) => {
  const user = await verifyToken(req.headers.authorization);

  if (!user) {
    return sendUnauthorized(res, "Authentication required. Please log in.");
  }

  // Attach user to request for use in controllers
  req.user = user;
  next();
};

/**
 * Middleware: Optional authentication
 * Attaches user info if logged in, but allows access without login
 * Used for messaging and browsing features
 */
const optionalAuth = async (req, res, next) => {
  const user = await verifyToken(req.headers.authorization);

  // Attach user if available, otherwise null
  req.user = user || null;
  next();
};

/**
 * Middleware: Require vendor role
 * User must be logged in AND be a vendor to access the route
 */
const requireVendor = async (req, res, next) => {
  const user = await verifyToken(req.headers.authorization);

  if (!user) {
    return sendUnauthorized(res, "Authentication required. Please log in.");
  }

  if (!user.profile || user.profile.user_type !== "vendor") {
    return sendForbidden(res, "Access restricted to vendors only.");
  }

  req.user = user;
  next();
};

/**
 * Middleware: Require client role
 * User must be logged in AND be a client to access the route
 */
const requireClient = async (req, res, next) => {
  const user = await verifyToken(req.headers.authorization);

  if (!user) {
    return sendUnauthorized(res, "Authentication required. Please log in.");
  }

  if (!user.profile || user.profile.user_type !== "client") {
    return sendForbidden(res, "Access restricted to clients only.");
  }

  req.user = user;
  next();
};

module.exports = {
  requireAuth,
  optionalAuth,
  requireVendor,
  requireClient,
  verifyToken,
};
