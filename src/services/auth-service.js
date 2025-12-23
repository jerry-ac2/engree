/**
 * Authentication Service
 * Handles all authentication-related business logic using Supabase Auth.
 * Clients and vendors can log in. Vendors must be logged in to access profiles.
 * Clients can browse without login but must log in before payments.
 */

const { supabasePublic, supabaseAdmin } = require("../config");
const { USER_TYPES } = require("../utils");

/**
 * Register a new user (client or vendor)
 * Creates auth user and profile in users table
 * @param {Object} userData - User registration data
 * @returns {Object} Created user data
 */
const registerUser = async ({ email, password, userType, username }) => {
  // Create auth user in Supabase
  const { data: authData, error: authError } =
    await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true, // Auto-confirm for now, can be changed to require email verification
    });

  if (authError) {
    throw new Error(authError.message);
  }

  // Create user profile in users table
  const { data: profile, error: profileError } = await supabaseAdmin
    .from("users")
    .insert({
      id: authData.user.id,
      email,
      username,
      user_type: userType,
    })
    .select()
    .single();

  if (profileError) {
    // Rollback: delete auth user if profile creation fails
    await supabaseAdmin.auth.admin.deleteUser(authData.user.id);
    throw new Error(profileError.message);
  }

  // If vendor, create vendor profile
  if (userType === USER_TYPES.VENDOR) {
    const { error: vendorError } = await supabaseAdmin
      .from("vendor_profiles")
      .insert({
        user_id: authData.user.id,
        business_name: username, // Default to username, can be updated later
        is_online: false,
      });

    if (vendorError) {
      console.error("Error creating vendor profile:", vendorError);
    }
  }

  return {
    user: {
      id: authData.user.id,
      email: authData.user.email,
    },
    profile,
  };
};

/**
 * Login a user
 * @param {string} email - User email
 * @param {string} password - User password
 * @returns {Object} Session and user data
 */
const loginUser = async (email, password) => {
  const { data, error } = await supabasePublic.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    throw new Error(error.message);
  }

  // Get user profile
  const { data: profile, error: profileError } = await supabaseAdmin
    .from("users")
    .select("*")
    .eq("id", data.user.id)
    .single();

  if (profileError) {
    throw new Error("User profile not found");
  }

  return {
    session: {
      accessToken: data.session.access_token,
      refreshToken: data.session.refresh_token,
      expiresAt: data.session.expires_at,
    },
    user: {
      id: data.user.id,
      email: data.user.email,
    },
    profile,
  };
};

/**
 * Logout a user
 * @param {string} accessToken - User's access token
 */
const logoutUser = async (accessToken) => {
  // Sign out from Supabase (invalidate session)
  const { error } = await supabaseAdmin.auth.signOut(accessToken);

  if (error) {
    throw new Error(error.message);
  }

  return { message: "Logged out successfully" };
};

/**
 * Get user by ID
 * @param {string} userId - User ID
 * @returns {Object} User profile
 */
const getUserById = async (userId) => {
  const { data, error } = await supabaseAdmin
    .from("users")
    .select("*")
    .eq("id", userId)
    .single();

  if (error) {
    throw new Error("User not found");
  }

  return data;
};

/**
 * Update user profile
 * @param {string} userId - User ID
 * @param {Object} updates - Profile updates
 * @returns {Object} Updated profile
 */
const updateUserProfile = async (userId, updates) => {
  const { data, error } = await supabaseAdmin
    .from("users")
    .update({
      ...updates,
      updated_at: new Date().toISOString(),
    })
    .eq("id", userId)
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data;
};

/**
 * Refresh access token
 * @param {string} refreshToken - Refresh token
 * @returns {Object} New session data
 */
const refreshSession = async (refreshToken) => {
  const { data, error } = await supabasePublic.auth.refreshSession({
    refresh_token: refreshToken,
  });

  if (error) {
    throw new Error("Failed to refresh session");
  }

  return {
    accessToken: data.session.access_token,
    refreshToken: data.session.refresh_token,
    expiresAt: data.session.expires_at,
  };
};

module.exports = {
  registerUser,
  loginUser,
  logoutUser,
  getUserById,
  updateUserProfile,
  refreshSession,
};
