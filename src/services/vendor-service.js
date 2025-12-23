/**
 * Vendor Service
 * Handles vendor-related business logic.
 * Vendors must be logged in to access their profile.
 */

const { supabaseAdmin } = require("../config");

/**
 * Get vendor profile by user ID
 * @param {string} userId - User ID
 * @returns {Object} Vendor profile with user data
 */
const getVendorProfile = async (userId) => {
  const { data, error } = await supabaseAdmin
    .from("vendor_profiles")
    .select(
      `
      *,
      users(id, email, username, created_at)
    `
    )
    .eq("user_id", userId)
    .single();

  if (error) {
    throw new Error("Vendor profile not found");
  }

  return data;
};

/**
 * Get vendor profile by vendor ID (for public viewing)
 * @param {string} vendorId - Vendor profile ID
 * @returns {Object} Public vendor profile
 */
const getVendorProfileById = async (vendorId) => {
  const { data, error } = await supabaseAdmin
    .from("vendor_profiles")
    .select(
      `
      id,
      user_id,
      business_name,
      description,
      is_online,
      last_seen_at,
      created_at,
      users(username)
    `
    )
    .eq("id", vendorId)
    .single();

  if (error) {
    throw new Error("Vendor not found");
  }

  return data;
};

/**
 * Update vendor profile
 * @param {string} userId - User ID
 * @param {Object} updates - Profile updates
 * @returns {Object} Updated vendor profile
 */
const updateVendorProfile = async (userId, updates) => {
  const allowedUpdates = [
    "business_name",
    "description",
    "automated_response",
    "is_online",
  ];

  // Filter to only allowed fields
  const filteredUpdates = {};
  for (const key of allowedUpdates) {
    if (updates[key] !== undefined) {
      filteredUpdates[key] = updates[key];
    }
  }

  const { data, error } = await supabaseAdmin
    .from("vendor_profiles")
    .update({
      ...filteredUpdates,
      updated_at: new Date().toISOString(),
    })
    .eq("user_id", userId)
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data;
};

/**
 * Get all vendors (for browsing)
 * @param {Object} options - Query options
 * @returns {Array} List of vendors
 */
const getAllVendors = async (options = {}) => {
  const { limit = 20, offset = 0, search = "" } = options;

  let query = supabaseAdmin
    .from("vendor_profiles")
    .select(
      `
      id,
      user_id,
      business_name,
      description,
      is_online,
      created_at,
      users(username)
    `
    )
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);

  // Add search filter if provided
  if (search) {
    query = query.or(
      `business_name.ilike.%${search}%,description.ilike.%${search}%`
    );
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(error.message);
  }

  return data;
};

/**
 * Update vendor online status
 * @param {string} userId - User ID
 * @param {boolean} isOnline - Online status
 */
const updateOnlineStatus = async (userId, isOnline) => {
  const { error } = await supabaseAdmin
    .from("vendor_profiles")
    .update({
      is_online: isOnline,
      last_seen_at: new Date().toISOString(),
    })
    .eq("user_id", userId);

  if (error) {
    throw new Error(error.message);
  }
};

/**
 * Get vendor services
 * @param {string} vendorId - Vendor profile ID
 * @returns {Array} List of services
 */
const getVendorServices = async (vendorId) => {
  const { data, error } = await supabaseAdmin
    .from("services")
    .select("*")
    .eq("vendor_id", vendorId)
    .eq("is_active", true)
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  return data;
};

/**
 * Create a new service
 * @param {string} vendorId - Vendor profile ID
 * @param {Object} serviceData - Service data
 * @returns {Object} Created service
 */
const createService = async (vendorId, serviceData) => {
  const { data, error } = await supabaseAdmin
    .from("services")
    .insert({
      vendor_id: vendorId,
      title: serviceData.title,
      description: serviceData.description,
      price: serviceData.price,
      is_active: true,
    })
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data;
};

/**
 * Update a service
 * @param {string} serviceId - Service ID
 * @param {string} vendorId - Vendor profile ID (for ownership check)
 * @param {Object} updates - Service updates
 * @returns {Object} Updated service
 */
const updateService = async (serviceId, vendorId, updates) => {
  const { data, error } = await supabaseAdmin
    .from("services")
    .update({
      ...updates,
      updated_at: new Date().toISOString(),
    })
    .eq("id", serviceId)
    .eq("vendor_id", vendorId)
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data;
};

module.exports = {
  getVendorProfile,
  getVendorProfileById,
  updateVendorProfile,
  getAllVendors,
  updateOnlineStatus,
  getVendorServices,
  createService,
  updateService,
};
