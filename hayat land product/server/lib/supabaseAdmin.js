import { createClient } from "@supabase/supabase-js";
import { env, isSupabaseConfigured } from "../config/env.js";

/**
 * Server-side Supabase client using the service-role key.
 * Returns null when Supabase env vars are not configured.
 */
export const supabaseAdmin = isSupabaseConfigured
  ? createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    })
  : null;

export { isSupabaseConfigured };
