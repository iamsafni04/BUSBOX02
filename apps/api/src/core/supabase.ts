// Server-side Supabase clients used exclusively inside apps/api (never bundled into frontend apps).
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { env, isSupabaseConfigured } from "../config/env.js";

let adminClient: SupabaseClient | null = null;
let authClient: SupabaseClient | null = null;

/**
 * Returns the privileged server-only Supabase client (service role) for trusted API operations.
 */
export function getSupabaseAdmin(): SupabaseClient {
  if (!isSupabaseConfigured()) {
    throw new Error(
      "Supabase is not configured. Copy apps/api/.env.example to apps/api/.env and set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY."
    );
  }
  if (!adminClient) {
    adminClient = createClient(env.supabaseUrl, env.supabaseServiceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
  }
  return adminClient;
}

/**
 * Returns a non-persisted Supabase Auth client used to verify user credentials and JWTs safely.
 */
export function getSupabaseAuthClient(): SupabaseClient {
  if (!env.supabaseUrl || !(env.supabasePublishableKey || env.supabaseServiceRoleKey)) {
    throw new Error("Supabase URL and publishable key are required for authentication.");
  }
  if (!authClient) {
    authClient = createClient(
      env.supabaseUrl,
      env.supabasePublishableKey || env.supabaseServiceRoleKey,
      { auth: { autoRefreshToken: false, persistSession: false } }
    );
  }
  return authClient;
}
