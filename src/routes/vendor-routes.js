/**
 * Vendor Routes
 * Routes for vendor profiles and services.
 * /vendors - public browsing
 * /vendors/profile - vendor's own profile (requires login)
 */

const express = require("express");
const router = express.Router();
const { vendorController } = require("../controllers");
const {
  requireVendor,
  vendorProfileRules,
  validate,
  uuidParamRules,
} = require("../middleware");

// ==================== Public Routes ====================

/**
 * GET /vendors
 * Browse all vendors (no login required)
 */
router.get("/", vendorController.getAllVendors);

/**
 * GET /vendors/:vendorId
 * View a vendor's public profile (no login required)
 */
router.get(
  "/:vendorId",
  uuidParamRules("vendorId"),
  validate,
  vendorController.getVendorById
);

/**
 * GET /vendors/:vendorId/services
 * View vendor's services (no login required)
 */
router.get(
  "/:vendorId/services",
  uuidParamRules("vendorId"),
  validate,
  vendorController.getVendorServices
);

// ==================== Protected Vendor Routes ====================

/**
 * GET /vendors/profile
 * Get current vendor's own profile (requires vendor login)
 */
router.get("/profile", requireVendor, vendorController.getMyProfile);

/**
 * PUT /vendors/profile
 * Update current vendor's profile (requires vendor login)
 */
router.put(
  "/profile",
  requireVendor,
  vendorProfileRules,
  validate,
  vendorController.updateMyProfile
);

/**
 * PUT /vendors/profile/online-status
 * Update vendor online status (requires vendor login)
 */
router.put(
  "/profile/online-status",
  requireVendor,
  vendorController.updateOnlineStatus
);

/**
 * POST /vendors/services
 * Create a new service (requires vendor login)
 */
router.post("/services", requireVendor, vendorController.createService);

/**
 * PUT /vendors/services/:serviceId
 * Update a service (requires vendor login)
 */
router.put(
  "/services/:serviceId",
  requireVendor,
  uuidParamRules("serviceId"),
  validate,
  vendorController.updateService
);

module.exports = router;
