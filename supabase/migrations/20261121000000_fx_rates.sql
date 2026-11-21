-- Live TRY→USDC rate (docs/INTERFACES.md §11). The agent reads public tickers every 10 minutes
-- and records each read here, whether or not it posted the rate on-chain. Public: the pool page
-- can show the rate history. Only the service role (the agent) writes.

create table fx_rates (
  id              bigint generated always as identity primary key,
  observed_at     timestamptz not null default now(),
  kurus_per_usdc  bigint check (kurus_per_usdc > 0),  -- null when the round was skipped
  sources         jsonb not null default '{}',          -- e.g. {"binance_usdc_try": 50.80, "btcturk_usdt_try": 50.74}
  spread_bps      integer,                              -- (max - min) / median of the sources
  posted          boolean not null default false,       -- sent with update_rate
  tx_signature    text,
  skipped_reason  text                                  -- why nothing was posted (unchanged, sources_disagree, ...)
);

create index fx_rates_observed_at on fx_rates (observed_at desc);

alter table fx_rates enable row level security;
create policy "fx rates are public" on fx_rates for select using (true);
