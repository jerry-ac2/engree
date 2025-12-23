/**
 * Config Index
 * Exports all configuration modules from a single entry point.
 */

const environment = require("./environment");
const { supabasePublic, supabaseAdmin } = require("./supabase");

module.exports = {
  environment,
  supabasePublic,
  supabaseAdmin,
};
