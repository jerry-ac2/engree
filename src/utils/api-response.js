/**
 * API Response Helpers
 * Provides consistent JSON response structure for all API endpoints.
 */

/**
 * Send a successful response
 * @param {Object} res - Express response object
 * @param {*} data - Data to include in response
 * @param {string} message - Optional success message
 * @param {number} statusCode - HTTP status code (default: 200)
 */
const sendSuccess = (
  res,
  data = null,
  message = "Success",
  statusCode = 200
) => {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
    timestamp: new Date().toISOString(),
  });
};

/**
 * Send an error response
 * @param {Object} res - Express response object
 * @param {string} message - Error message
 * @param {number} statusCode - HTTP status code (default: 500)
 * @param {*} errors - Optional additional error details
 */
const sendError = (
  res,
  message = "An error occurred",
  statusCode = 500,
  errors = null
) => {
  return res.status(statusCode).json({
    success: false,
    message,
    errors,
    timestamp: new Date().toISOString(),
  });
};

/**
 * Send a created response (201)
 */
const sendCreated = (res, data = null, message = "Created successfully") => {
  return sendSuccess(res, data, message, 201);
};

/**
 * Send a not found response (404)
 */
const sendNotFound = (res, message = "Resource not found") => {
  return sendError(res, message, 404);
};

/**
 * Send an unauthorized response (401)
 */
const sendUnauthorized = (res, message = "Unauthorized access") => {
  return sendError(res, message, 401);
};

/**
 * Send a forbidden response (403)
 */
const sendForbidden = (res, message = "Access forbidden") => {
  return sendError(res, message, 403);
};

/**
 * Send a bad request response (400)
 */
const sendBadRequest = (res, message = "Bad request", errors = null) => {
  return sendError(res, message, 400, errors);
};

module.exports = {
  sendSuccess,
  sendError,
  sendCreated,
  sendNotFound,
  sendUnauthorized,
  sendForbidden,
  sendBadRequest,
};
