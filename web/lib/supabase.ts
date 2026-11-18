import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Browser client with the anon key. RLS limits each signed-in user to their own
// policies, requests and claims (docs/INTERFACES.md §6); prices are public.
let client: SupabaseClient | null = null;

export function supabase(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  client ??= createClient(url, key);
  return client;
}

/** kuruş → "1.234,56 TL" */
export const formatTry = (kurus: number) =>
  (kurus / 100).toLocaleString("tr-TR", { style: "currency", currency: "TRY" });

/** micro-USDC → "4.20 USDC" */
export const formatUsdc = (micro: number) => `${(micro / 1e6).toFixed(2)} USDC`;
