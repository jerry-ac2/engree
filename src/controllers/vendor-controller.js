/**
 * Vendor Controller
 * Handles HTTP requests for vendor-related endpoints.
 * Vendors must be logged in to access their profile.
 */

const { vendorService } = require("../services");
const { sendSuccess, sendCreated, sendError } = require("../utils");
const { asyncHandler } = require("../middleware");

/**
 * GET /vendors
 * Get all vendors (public, for browsing)
 */
const getAllVendors = asyncHandler(async (req, res) => {
  const { limit, offset, search } = req.query;

  const vendors = await vendorService.getAllVendors({
    limit: parseInt(limit, 10) || 20,
    offset: parseInt(offset, 10) || 0,
    search,
  });

  return sendSuccess(res, vendors);
});

/**
 * GET /vendors/:vendorId
 * Get vendor profile by ID (public)
 */
const getVendorById = asyncHandler(async (req, res) => {
  const { vendorId } = req.params;

  const vendor = await vendorService.getVendorProfileById(vendorId);
  return sendSuccess(res, vendor);
});

/**
 * GET /vendors/profile
 * Get current vendor's own profile (requires vendor login)
 */
const getMyProfile = asyncHandler(async (req, res) => {
  const userId = req.user.id;

  const profile = await vendorService.getVendorProfile(userId);
  return sendSuccess(res, profile);
});

/**
 * PUT /vendors/profile
 * Update current vendor's profile (requires vendor login)
 */
const updateMyProfile = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const updates = req.body;

  const profile = await vendorService.updateVendorProfile(userId, updates);
  return sendSuccess(res, profile, "Profile updated successfully");
});

/**
 * PUT /vendors/profile/online-status
 * Update vendor online status
 */
const updateOnlineStatus = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const { isOnline } = req.body;

  await vendorService.updateOnlineStatus(userId, isOnline);
  return sendSuccess(res, { isOnline }, "Status updated");
});

/**
 * GET /vendors/:vendorId/services
 * Get all services offered by a vendor
 */
const getVendorServices = asyncHandler(async (req, res) => {
  const { vendorId } = req.params;

  const services = await vendorService.getVendorServices(vendorId);
  return sendSuccess(res, services);
});

/**
 * POST /vendors/services
 * Create a new service (requires vendor login)
 */
const createService = asyncHandler(async (req, res) => {
  const userId = req.user.id;

  // Get vendor profile ID
  const profile = await vendorService.getVendorProfile(userId);

  const service = await vendorService.createService(profile.id, req.body);
  return sendCreated(res, service, "Service created successfully");
});

/**
 * PUT /vendors/services/:serviceId
 * Update a service (requires vendor login)
 */
const updateService = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const { serviceId } = req.params;

  // Get vendor profile ID
  const profile = await vendorService.getVendorProfile(userId);

  const service = await vendorService.updateService(
    serviceId,
    profile.id,
    req.body
  );
  return sendSuccess(res, service, "Service updated successfully");
});

module.exports = {
  getAllVendors,
  getVendorById,
  getMyProfile,
  updateMyProfile,
  updateOnlineStatus,
  getVendorServices,
  createService,
  updateService,
};
