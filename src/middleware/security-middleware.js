/**
 * Security Middleware
 * Configures security headers and rate limiting.
 */

const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const { environment } = require("../config");

/**
 * Helmet middleware configuration
 * Sets security HTTP headers
 */
const securityHeaders = helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
    },
  },
  crossOriginEmbedderPolicy: false,
});

/**
 * General API rate limiter
 * Limits requests per IP to prevent abuse
 */
const generalRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Max 100 requests per 15 minutes
  message: {
    success: false,
    message: "Too many requests, please try again later.",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

/**
 * Auth endpoints rate limiter
 * Stricter limits for login/register to prevent brute force
 */
const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // Max 10 auth attempts per 15 minutes
  message: {
    success: false,
    message: "Too many authentication attempts, please try again later.",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

/**
 * Payment endpoints rate limiter
 * Moderate limits for payment operations
 */
const paymentRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 30, // Max 30 payment operations per 15 minutes
  message: {
    success: false,
    message: "Too many payment requests, please try again later.",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

/**
 * Message endpoints rate limiter
 * Prevent spam messaging
 */
const messageRateLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 20, // Max 20 messages per minute
  message: {
    success: false,
    message: "Message rate limit exceeded, please slow down.",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

module.exports = {
  securityHeaders,
  generalRateLimiter,
  authRateLimiter,
  paymentRateLimiter,
  messageRateLimiter,
};
