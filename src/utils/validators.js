/**
 * Input Validators
 * Custom validation functions for sanitizing and validating user input.
 */

/**
 * Sanitize a string by trimming and removing potential XSS characters
 * @param {string} input - Input string to sanitize
 * @returns {string} Sanitized string
 */
const sanitizeString = (input) => {
  if (typeof input !== "string") return "";
  return input
    .trim()
    .replace(/[<>]/g, "") // Remove < and > to prevent basic XSS
    .slice(0, 10000); // Limit length to prevent DOS
};

/**
 * Validate email format
 * @param {string} email - Email to validate
 * @returns {boolean} True if valid email format
 */
const isValidEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

/**
 * Validate password strength
 * Minimum 8 characters, at least one letter and one number
 * @param {string} password - Password to validate
 * @returns {boolean} True if password meets requirements
 */
const isValidPassword = (password) => {
  if (!password || password.length < 8) return false;
  const hasLetter = /[a-zA-Z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  return hasLetter && hasNumber;
};

/**
 * Validate UUID format
 * @param {string} uuid - UUID to validate
 * @returns {boolean} True if valid UUID format
 */
const isValidUUID = (uuid) => {
  const uuidRegex =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  return uuidRegex.test(uuid);
};

/**
 * Validate positive number
 * @param {*} value - Value to validate
 * @returns {boolean} True if positive number
 */
const isPositiveNumber = (value) => {
  const num = parseFloat(value);
  return !isNaN(num) && num > 0;
};

/**
 * Validate non-negative number (zero or positive)
 * @param {*} value - Value to validate
 * @returns {boolean} True if non-negative number
 */
const isNonNegativeNumber = (value) => {
  const num = parseFloat(value);
  return !isNaN(num) && num >= 0;
};

/**
 * Sanitize user type (client or vendor)
 * @param {string} userType - User type to validate
 * @returns {string|null} Valid user type or null
 */
const validateUserType = (userType) => {
  const validTypes = ["client", "vendor"];
  const sanitized = sanitizeString(userType).toLowerCase();
  return validTypes.includes(sanitized) ? sanitized : null;
};

module.exports = {
  sanitizeString,
  isValidEmail,
  isValidPassword,
  isValidUUID,
  isPositiveNumber,
  isNonNegativeNumber,
  validateUserType,
};
