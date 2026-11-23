// Supabase Edge Function entry point (Deno). All logic is in handler.ts.
// SUPABASE_URL, SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY are provided by Supabase.
import { handle } from './handler.ts';

const env = (name: string) => {
  const v = Deno.env.get(name);
  if (!v) throw new Error(`sign-in-code: ${name} is not set`);
  return v;
};

Deno.serve((req) =>
  handle(req, {
    supabaseUrl: env('SUPABASE_URL'),
    anonKey: env('SUPABASE_ANON_KEY'),
    serviceKey: env('SUPABASE_SERVICE_ROLE_KEY'),
    fetch,
  }),
);
