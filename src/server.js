/**
 * Server Entry Point
 * Starts the Express server and handles graceful shutdown.
 */

const app = require("./app");
const { environment } = require("./config");

const PORT = environment.port;

// Start server
const server = app.listen(PORT, () => {
  console.log("=========================================");
  console.log(`  Engree API Server`);
  console.log("=========================================");
  console.log(`  Environment: ${environment.nodeEnv}`);
  console.log(`  Port: ${PORT}`);
  console.log(`  API URL: http://localhost:${PORT}/api/v1`);
  console.log(`  Health: http://localhost:${PORT}/api/v1/health`);
  console.log("=========================================");
  console.log(`  Server started at ${new Date().toISOString()}`);
  console.log("=========================================");
});

// ==================== Graceful Shutdown ====================

const gracefulShutdown = (signal) => {
  console.log(`\n${signal} received. Shutting down gracefully...`);

  server.close((err) => {
    if (err) {
      console.error("Error during shutdown:", err);
      process.exit(1);
    }

    console.log("Server closed. Goodbye!");
    process.exit(0);
  });

  // Force close after 10 seconds
  setTimeout(() => {
    console.error("Forced shutdown after timeout");
    process.exit(1);
  }, 10000);
};

// Listen for termination signals
process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
process.on("SIGINT", () => gracefulShutdown("SIGINT"));

// Handle uncaught exceptions
process.on("uncaughtException", (err) => {
  console.error("Uncaught Exception:", err);
  gracefulShutdown("UNCAUGHT_EXCEPTION");
});

// Handle unhandled promise rejections
process.on("unhandledRejection", (reason, promise) => {
  console.error("Unhandled Rejection at:", promise, "reason:", reason);
});

module.exports = server;
