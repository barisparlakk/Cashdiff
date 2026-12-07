// Supabase Edge Function entry point (Deno). All logic is in handler.ts.
// Optional secrets: COINGECKO_API_KEY (paid key) or COINGECKO_DEMO_API_KEY (free demo key).
// Without either it uses CoinGecko's keyless public API.
import { handle } from './handler.ts';

const opt = (name: string) => Deno.env.get(name) || undefined;

Deno.serve((req) =>
  handle(req, {
    keys: { pro: opt('COINGECKO_API_KEY'), demo: opt('COINGECKO_DEMO_API_KEY') },
    fetch,
  }),
);
