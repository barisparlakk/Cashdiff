-- Confirmed affiliate commissions the agent paid into the pool with `contribute`
-- (docs/INTERFACES.md §12). The row is inserted as `sending` before the transaction, so the
-- unique order_ref_hash stops a second payment for the same order. Only the service role (the
-- agent) reads and writes.

create table contributions (
  id              bigint generated always as identity primary key,
  order_ref_hash  text not null unique,                 -- same hash as affiliate_events
  store           text not null,
  commission      bigint not null check (commission > 0),        -- kuruş
  kurus_per_usdc  bigint not null check (kurus_per_usdc > 0),    -- the pool's rate when sent
  amount_usdc     bigint not null check (amount_usdc > 0),       -- micro-USDC
  status          text not null default 'sending' check (status in ('sending', 'sent')),
  tx_signature    text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

alter table contributions enable row level security;
