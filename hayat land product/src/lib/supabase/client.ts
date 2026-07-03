import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./types";

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/**
 * Whether Supabase is configured for this deployment.
 * All app data (guruhlar, oquvchilar, to'lovlar, davomat, xarajatlar,
 * xabarlar, xodimlar, academy settings, ...) is stored in Supabase — see
 * ../data/api.ts. When these env vars are missing, the app shows a
 * configuration-required screen instead of silently falling back to any
 * local/in-browser store.
 */
export const isSupabaseConfigured = Boolean(url && anonKey);

let _client: SupabaseClient<Database> | null = null;

/**
 * Lazily-created singleton Supabase client.
 * Returns null when Supabase env vars are not configured (demo mode).
 */
export function getSupabase(): SupabaseClient<Database> | null {
  if (!isSupabaseConfigured) return null;
  if (!_client) {
    _client = createClient<Database>(url as string, anonKey as string, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        storageKey: "hayatland_supabase_auth",
      },
      realtime: {
        params: { eventsPerSecond: 10 },
      },
    });
  }
  return _client;
}

export const supabase = getSupabase();
