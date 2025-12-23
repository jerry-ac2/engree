/**
 * Supabase Client Configuration
 * Creates and exports Supabase client instances for different use cases.
 */

const { createClient } = require("@supabase/supabase-js");
const environment = require("./environment");

/**
 * Public Supabase client
 * Uses anon key - for client-facing operations with RLS applied
 */
const supabasePublic = createClient(
  environment.supabase.url,
  environment.supabase.anonKey,
  {
    auth: {
      autoRefreshToken: true,
      persistSession: false, // Server-side, no session persistence needed
    },
  }
);

/**
 * Admin Supabase client
 * Uses service key - bypasses RLS, for server-side admin operations only
 * NEVER expose this client or its operations to the frontend
 */
const supabaseAdmin = createClient(
  environment.supabase.url,
  environment.supabase.serviceKey,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  }
);

module.exports = {
  supabasePublic,
  supabaseAdmin,
};
