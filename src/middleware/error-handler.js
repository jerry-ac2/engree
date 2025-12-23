/**
 * Error Handler Middleware
 * Centralized error handling for the entire application.
 * Catches all errors and returns consistent error responses.
 */

const { environment } = require("../config");
const { sendError } = require("../utils");

/**
 * Global error handler middleware
 * Must be the last middleware in the chain
 */
const errorHandler = (err, req, res, next) => {
  // Log error for debugging (only detailed logs in development)
  console.error("Error:", {
    message: err.message,
    stack: environment.nodeEnv === "development" ? err.stack : undefined,
    path: req.path,
    method: req.method,
    timestamp: new Date().toISOString(),
  });

  // Determine status code
  const statusCode = err.statusCode || err.status || 500;

  // Create error response
  const errorMessage =
    environment.nodeEnv === "production" && statusCode === 500
      ? "An unexpected error occurred" // Hide internal errors in production
      : err.message || "An error occurred";

  // Include additional error details in development
  const errorDetails =
    environment.nodeEnv === "development" ? { stack: err.stack } : null;

  return sendError(res, errorMessage, statusCode, errorDetails);
};

/**
 * Not found handler middleware
 * Catches requests to undefined routes
 */
const notFoundHandler = (req, res) => {
  return sendError(
    res,
    `Route not found: ${req.method} ${req.originalUrl}`,
    404
  );
};

/**
 * Async handler wrapper
 * Wraps async route handlers to catch errors automatically
 * @param {Function} fn - Async function to wrap
 */
const asyncHandler = (fn) => {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

module.exports = {
  errorHandler,
  notFoundHandler,
  asyncHandler,
};
