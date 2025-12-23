/**
 * Middleware Index
 * Exports all middleware modules from a single entry point.
 */

const authMiddleware = require("./auth-middleware");
const errorHandler = require("./error-handler");
const validationMiddleware = require("./validation-middleware");
const securityMiddleware = require("./security-middleware");

module.exports = {
  ...authMiddleware,
  ...errorHandler,
  ...validationMiddleware,
  ...securityMiddleware,
};
