import { createClient } from "@supabase/supabase-js";

// Server-only. Uses the service role key, which bypasses row-level security.
// NEVER import this in a client component and NEVER prefix the key with NEXT_PUBLIC_.
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Missing Supabase service role settings");
  return createClient(url, key, { auth: { persistSession: false } });
}