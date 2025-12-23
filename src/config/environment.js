/**
 * Environment Configuration
 * Centralizes all environment variables for easy access throughout the app.
 * All secrets are loaded from .env file and never exposed to client.
 */

require("dotenv").config();

const environment = {
  // Server settings
  port: process.env.PORT || 3000,
  nodeEnv: process.env.NODE_ENV || "development",

  // Supabase configuration
  supabase: {
    url: process.env.SUPABASE_URL,
    anonKey: process.env.SUPABASE_ANON_KEY,
    serviceKey: process.env.SUPABASE_SERVICE_KEY, // Never expose this to client
  },

  // Platform settings
  platform: {
    feePercentage: parseInt(process.env.ENGREENE_FEE_PERCENTAGE, 10) || 10,
    walletId: process.env.ENGREENE_WALLET_ID,
  },

  // Messenger reminder intervals
  messenger: {
    reminderHoursFirst: parseInt(process.env.REMINDER_HOURS_FIRST, 10) || 8,
    reminderHoursSecond: parseInt(process.env.REMINDER_HOURS_SECOND, 10) || 24,
    reminderDaysThird: parseInt(process.env.REMINDER_DAYS_THIRD, 10) || 2,
    reminderDaysFinal: parseInt(process.env.REMINDER_DAYS_FINAL, 10) || 7,
  },
};

// Validate required environment variables
const requiredEnvVars = [
  "SUPABASE_URL",
  "SUPABASE_ANON_KEY",
  "SUPABASE_SERVICE_KEY",
];
const missingEnvVars = requiredEnvVars.filter((envVar) => !process.env[envVar]);

if (missingEnvVars.length > 0) {
  console.error(
    `Missing required environment variables: ${missingEnvVars.join(", ")}`
  );
  console.error("Please check your .env file");
}

module.exports = environment;
