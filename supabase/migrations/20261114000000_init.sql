-- CashDiff initial schema. Contract: docs/INTERFACES.md section 6.
-- Money: prices in kuruş (bigint), USDC in micro-USDC (bigint). Never floats.

create extension if not exists pgcrypto;

-- Products and prices ------------------------------------------------------

create table products (
  id            uuid primary key default gen_random_uuid(),
  url           text not null unique,              -- normalized (agent/src/normalize.ts)
  product_hash  text not null unique,              -- hex sha256(url), 64 chars
  store         text not null,
  title         text,
  active        boolean not null default true,
  created_at    timestamptz not null default now(),
  constraint product_hash_hex check (product_hash ~ '^[0-9a-f]{64}$')
);

create table price_observations (
  id           bigint generated always as identity primary key,
  product_id   uuid not null references products(id) on delete cascade,
  price        bigint not null check (price > 0),  -- kuruş
  currency     text not null default 'TRY',
  in_stock     boolean,
  seller       text,
  source       text not null check (source in ('jsonld', 'embedded', 'llm', 'demo')),
  observed_at  timestamptz not null default now()
);
create index price_observations_product_time on price_observations (product_id, observed_at desc);

create table fetch_failures (
  id           bigint generated always as identity primary key,
  product_id   uuid not null references products(id) on delete cascade,
  stage        text not null check (stage in ('robots', 'http', 'parse')),
  http_status  int,
  error        text,
  observed_at  timestamptz not null default now()
);
create index fetch_failures_product_time on fetch_failures (product_id, observed_at desc);

create table collector_runs (
  id           bigint generated always as identity primary key,
  started_at   timestamptz not null,
  finished_at  timestamptz,
  total        int not null default 0,
  ok           int not null default 0,
  failed       int not null default 0,
  by_store     jsonb not null default '{}'::jsonb
);

-- Users, policies, payouts -------------------------------------------------

create table users (
  id              uuid primary key references auth.users(id) on delete cascade,
  wallet_address  text unique,                     -- no names or addresses (KVKK)
  created_at      timestamptz not null default now()
);

create table policies (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references users(id) on delete cascade,
  product_id      uuid not null references products(id),
  store           text not null,
  order_ref_hash  text not null unique,            -- sha256(store || ':' || order_id); raw order id not stored
  purchase_price  bigint not null check (purchase_price > 0),  -- kuruş, agent-observed
  currency        text not null default 'TRY',
  purchased_at    timestamptz not null,
  starts_at       timestamptz not null,
  expires_at      timestamptz not null,
  cap_usdc        bigint not null check (cap_usdc > 0),        -- micro-USDC
  status          text not null default 'pending'
                  check (status in ('pending', 'active', 'paid', 'expired', 'cancelled')),
  policy_pubkey   text unique,
  create_tx       text,
  created_at      timestamptz not null default now(),
  check (expires_at > starts_at)
);
create index policies_user on policies (user_id);
create index policies_active_product on policies (product_id) where status = 'active';

create table attestations (
  id                  bigint generated always as identity primary key,
  product_id          uuid not null references products(id),
  observation_id      bigint not null references price_observations(id),
  price               bigint not null,               -- kuruş
  observed_at         timestamptz not null,
  attestation_pubkey  text unique,
  tx_signature        text,
  created_at          timestamptz not null default now(),
  unique (product_id, observed_at)
);

create table claims (
  id             bigint generated always as identity primary key,
  policy_id      uuid not null unique references policies(id),
  amount_usdc    bigint not null check (amount_usdc > 0),  -- micro-USDC
  attestation_a  bigint not null references attestations(id),
  attestation_b  bigint not null references attestations(id),
  tx_signature   text,
  status         text not null default 'pending'
                 check (status in ('pending', 'submitted', 'confirmed', 'failed')),
  created_at     timestamptz not null default now()
);

-- Simulated affiliate network (demo-store) ---------------------------------

create table affiliate_events (
  id              bigint generated always as identity primary key,
  order_ref_hash  text not null,
  store           text not null,
  sale_amount     bigint not null,                 -- kuruş
  commission      bigint not null,                 -- kuruş
  status          text not null check (status in ('sale_pending', 'confirmed', 'reversed')),
  created_at      timestamptz not null default now()
);
create index affiliate_events_order on affiliate_events (order_ref_hash, created_at);

-- Landing-page waitlist (web/) ---------------------------------------------

create table waitlist (
  id          bigint generated always as identity primary key,
  email       text not null unique,
  created_at  timestamptz not null default now()
);

-- Row-level security -------------------------------------------------------
-- The agent and Edge Functions use the service-role key, which bypasses RLS.
-- Tables without a policy below are service-role only.

alter table products            enable row level security;
alter table price_observations  enable row level security;
alter table fetch_failures      enable row level security;
alter table collector_runs      enable row level security;
alter table users               enable row level security;
alter table policies            enable row level security;
alter table attestations        enable row level security;
alter table claims              enable row level security;
alter table affiliate_events    enable row level security;
alter table waitlist            enable row level security;

create policy "products are public"           on products           for select using (true);
create policy "price history is public"       on price_observations for select using (true);
create policy "attestations are public"       on attestations       for select using (true);

create policy "read own user row"   on users for select using (auth.uid() = id);
create policy "update own wallet"   on users for update using (auth.uid() = id) with check (auth.uid() = id);

create policy "read own policies"   on policies for select using (auth.uid() = user_id);
create policy "read own claims"     on claims   for select
  using (exists (select 1 from policies p where p.id = claims.policy_id and p.user_id = auth.uid()));

create policy "anyone can join the waitlist" on waitlist for insert to anon, authenticated with check (true);
