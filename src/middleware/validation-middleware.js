/**
 * Validation Middleware
 * Uses express-validator to validate and sanitize incoming request data.
 */

const { validationResult, body, param, query } = require("express-validator");
const { sendBadRequest } = require("../utils");

/**
 * Middleware to check validation results
 * Returns 400 error if validation fails
 */
const validate = (req, res, next) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    const formattedErrors = errors.array().map((err) => ({
      field: err.path,
      message: err.msg,
      value: err.value,
    }));

    return sendBadRequest(res, "Validation failed", formattedErrors);
  }

  next();
};

// ==================== Auth Validation Rules ====================

const loginRules = [
  body("email")
    .trim()
    .isEmail()
    .withMessage("Please provide a valid email address")
    .normalizeEmail(),
  body("password").isLength({ min: 1 }).withMessage("Password is required"),
];

const registerRules = [
  body("email")
    .trim()
    .isEmail()
    .withMessage("Please provide a valid email address")
    .normalizeEmail(),
  body("password")
    .isLength({ min: 8 })
    .withMessage("Password must be at least 8 characters")
    .matches(/[a-zA-Z]/)
    .withMessage("Password must contain at least one letter")
    .matches(/[0-9]/)
    .withMessage("Password must contain at least one number"),
  body("userType")
    .trim()
    .isIn(["client", "vendor"])
    .withMessage("User type must be either client or vendor"),
  body("username")
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage("Username must be between 2 and 50 characters"),
];

// ==================== Vendor Validation Rules ====================

const vendorProfileRules = [
  body("businessName")
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage("Business name must be between 2 and 100 characters"),
  body("description")
    .optional()
    .trim()
    .isLength({ max: 2000 })
    .withMessage("Description cannot exceed 2000 characters"),
  body("automatedResponse")
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage("Automated response cannot exceed 500 characters"),
];

// ==================== Cart Validation Rules ====================

const addToCartRules = [
  body("serviceId").isUUID().withMessage("Invalid service ID format"),
  body("quantity")
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage("Quantity must be between 1 and 100"),
  body("options")
    .optional()
    .isObject()
    .withMessage("Options must be an object"),
];

const cartItemIdRules = [
  param("itemId").isUUID().withMessage("Invalid cart item ID format"),
];

// ==================== Wallet Validation Rules ====================

const addCardRules = [
  body("cardToken").trim().notEmpty().withMessage("Card token is required"),
  body("lastFourDigits")
    .trim()
    .isLength({ min: 4, max: 4 })
    .withMessage("Last four digits of card required"),
  body("cardType")
    .trim()
    .isIn(["visa", "mastercard", "amex", "other"])
    .withMessage("Invalid card type"),
];

const depositRules = [
  body("amount")
    .isFloat({ min: 1, max: 1000000 })
    .withMessage("Amount must be between 1 and 1,000,000"),
  body("cardId").isUUID().withMessage("Invalid card ID format"),
];

// ==================== Message Validation Rules ====================

const sendMessageRules = [
  body("vendorId").isUUID().withMessage("Invalid vendor ID format"),
  body("content")
    .trim()
    .isLength({ min: 1, max: 5000 })
    .withMessage("Message content must be between 1 and 5000 characters"),
];

// ==================== Order Validation Rules ====================

const orderIdRules = [
  param("orderId").isUUID().withMessage("Invalid order ID format"),
];

// ==================== UUID Validation Rules ====================

const uuidParamRules = (paramName) => [
  param(paramName).isUUID().withMessage(`Invalid ${paramName} format`),
];

module.exports = {
  validate,
  loginRules,
  registerRules,
  vendorProfileRules,
  addToCartRules,
  cartItemIdRules,
  addCardRules,
  depositRules,
  sendMessageRules,
  orderIdRules,
  uuidParamRules,
};
