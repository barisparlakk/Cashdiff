-- Security hardening (16 Dec 2026). Apply by hand in the SQL Editor (supabase/README.md).
-- Changes no data and no reads; the web app, extension and app keep working as they are.

-- 1. users: a signed-in user may change only the payout wallet on their own row. RLS already
--    limits updates to their own row; this also stops them changing created_at or any column
--    added later. The service role (agent, Edge Functions) is not affected.
revoke update on public.users from anon, authenticated;
grant update (wallet_address) on public.users to authenticated;

-- 2. waitlist: the anon key can insert directly, past /api/waitlist's checks, so the table checks
--    the email too (same rule as the form). NOT VALID leaves rows already there untouched.
alter table public.waitlist add constraint waitlist_email_format
  check (char_length(email) <= 254 and email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$') not valid;
