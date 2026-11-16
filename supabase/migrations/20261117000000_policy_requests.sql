-- Policy requests (docs/INTERFACES.md §5). The create-policy Edge Function inserts a pending
-- request; the agent's policy worker on the Mac checks the price, calls create_policy on devnet,
-- and sets the request to accepted or rejected.

create table policy_requests (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references users(id) on delete cascade,
  store           text not null,
  product_url     text not null,                    -- normalized (agent/src/normalize.ts)
  product_hash    text not null check (product_hash ~ '^[0-9a-f]{64}$'),
  order_ref_hash  text not null unique,             -- sha256(store || ':' || order_id); raw order id not stored
  claimed_price   bigint not null check (claimed_price > 0),   -- kuruş, from the user's order page
  currency        text not null default 'TRY',
  purchased_at    timestamptz not null,
  wallet_address  text not null,                    -- payout wallet at request time (policy.user on-chain)
  status          text not null default 'pending'
                  check (status in ('pending', 'accepted', 'rejected')),
  reason          text check (reason in ('price_mismatch', 'exposure_limit', 'fetch_failed', 'not_a_product_page', 'already_protected', 'internal_error')),
  observed_price  bigint check (observed_price > 0), -- kuruş, what the agent saw
  policy_id       uuid references policies(id),
  policy_pubkey   text,
  tx_signature    text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  check ((status = 'rejected') = (reason is not null))
);
create index policy_requests_pending on policy_requests (created_at) where status = 'pending';
create index policy_requests_user on policy_requests (user_id, created_at desc);

alter table policy_requests enable row level security;
create policy "read own policy requests" on policy_requests for select using (auth.uid() = user_id);
-- Inserts come from the Edge Function (service role). Updates come from the agent (service role).

-- Every signed-in user gets a public.users row, so the wallet can be saved before the first purchase.
create function public.handle_new_auth_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.users (id) values (new.id) on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

-- Users who signed up before this migration.
insert into public.users (id) select id from auth.users on conflict (id) do nothing;

-- Solana wallet addresses are base58, 32–44 characters.
alter table users add constraint wallet_address_base58
  check (wallet_address is null or wallet_address ~ '^[1-9A-HJ-NP-Za-km-z]{32,44}$');
