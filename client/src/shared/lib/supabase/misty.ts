import "server-only";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { mistyUnavailable } from "../auth/misty-gateway";

// This key bypasses RLS. Keep it private to the link store and the scoped
// recruitment RPCs. Never attach browser cookies or re-export it from the barrel.
export function createMistyServerClient<Database>() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_MISTY_SECRET_KEY;
  if (!url || !key) throw mistyUnavailable();

  return createSupabaseClient<Database>(url, key, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
    global: {
      fetch: (input, init) =>
        fetch(input, {
          ...init,
          cache: "no-store",
          signal: AbortSignal.timeout(5000),
        }),
    },
  });
}
