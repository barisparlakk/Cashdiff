-- Refund → savings swaps (docs/INTERFACES.md §15): one row per confirmed Jupiter swap from the
-- save page, USDC into gold (XAUt0), Bitcoin (cbBTC) or SOL on Solana mainnet. The web inserts the
-- row with the user's own session after the swap lands; a user reads only their own rows.
-- Only wallet, tokens, amounts and the transaction (KVKK).
create table savings_swaps (
  id                bigint generated always as identity primary key,
  user_id           uuid not null default auth.uid() references users(id) on delete cascade,
  wallet            text not null check (wallet ~ '^[1-9A-HJ-NP-Za-km-z]{32,44}$'),  -- the mainnet wallet that signed
  input_mint        text not null check (input_mint = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'),  -- USDC
  output_mint       text not null check (output_mint in (
                      'AymATz4TCL9sWNEEV9Kvyz45CHVhDZ6kUgjTJPzLpU9P',   -- XAUt0 (gold)
                      'cbbtcf3aa214zXHbiAZQwf4122FBYbraNdFqgw4iMij',    -- cbBTC
                      'So11111111111111111111111111111111111111112')),  -- SOL (wrapped)
  in_amount         bigint not null check (in_amount > 0),           -- micro-USDC
  out_amount        bigint not null check (out_amount > 0),          -- raw units of the output token
  lira_value_kurus  bigint not null check (lira_value_kurus > 0),    -- what the user typed, in kuruş
  request_id        text check (length(request_id) <= 200),          -- Jupiter's /order requestId
  tx_signature      text not null unique check (tx_signature ~ '^[1-9A-HJ-NP-Za-km-z]{64,90}$'),
  created_at        timestamptz not null default now()
);
create index savings_swaps_user on savings_swaps (user_id, created_at desc);

alter table savings_swaps enable row level security;

create policy "insert own savings swaps" on savings_swaps
  for insert to authenticated with check (user_id = auth.uid());

create policy "read own savings swaps" on savings_swaps
  for select to authenticated using (user_id = auth.uid());
