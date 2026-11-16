// Supabase Edge Function entry point (Deno). All logic is in handler.ts.
// SUPABASE_URL, SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY are provided by Supabase.
// Optional secret DEMO_STORE_HOSTS: extra comma-separated demo-store hosts.
import { handle } from './handler.ts';

const env = (name: string) => {
  const v = Deno.env.get(name);
  if (!v) throw new Error(`create-policy: ${name} is not set`);
  return v;
};

Deno.serve((req) =>
  handle(req, {
    supabaseUrl: env('SUPABASE_URL'),
    anonKey: env('SUPABASE_ANON_KEY'),
    serviceKey: env('SUPABASE_SERVICE_ROLE_KEY'),
    demoHosts: (Deno.env.get('DEMO_STORE_HOSTS') ?? '').split(',').map((h) => h.trim().toLowerCase()).filter(Boolean),
    fetch,
    now: () => new Date(),
  }),
);
