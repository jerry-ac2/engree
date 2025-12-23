/**
 * Express Application Configuration
 * Configures Express with middleware, routes, and error handling.
 * Separating app from server allows for easier testing.
 */

const express = require("express");
const cors = require("cors");
const { environment } = require("./config");
const routes = require("./routes");
const {
  securityHeaders,
  generalRateLimiter,
  errorHandler,
  notFoundHandler,
} = require("./middleware");

// Create Express app
const app = express();

// ==================== Security Middleware ====================

// Set security HTTP headers
app.use(securityHeaders);

// Enable CORS
app.use(
  cors({
    origin:
      environment.nodeEnv === "production"
        ? process.env.ALLOWED_ORIGINS?.split(",")
        : "*",
    credentials: true,
  })
);

// ==================== Request Parsing ====================

// Parse JSON bodies
app.use(express.json({ limit: "10mb" }));

// Parse URL-encoded bodies
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// ==================== Rate Limiting ====================

// Apply general rate limiting to all routes
app.use(generalRateLimiter);

// ==================== Request Logging (Development) ====================

if (environment.nodeEnv === "development") {
  app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
    next();
  });
}

// ==================== API Routes ====================

// Mount all routes under /api/v1
app.use("/api/v1", routes);

// Root endpoint
app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Welcome to Engree API",
    version: "1.0.0",
    documentation: "/api/v1/health",
  });
});

// ==================== Error Handling ====================

// Handle 404 - Route not found
app.use(notFoundHandler);

// Global error handler
app.use(errorHandler);

module.exports = app;
