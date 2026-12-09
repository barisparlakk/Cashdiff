-- What CashDiff watches, for the Seeker app before sign-in (docs/INTERFACES.md §15, #127).
-- One row per real-store product: its first price read in the last 30 days and its latest one. The
-- app turns both into dollars with CoinGecko's USDC/TRY for that day, so someone who hasn't signed
-- in can already see "the price didn't drop, the lira did".
--
-- Products and price reads are public already (§6), so the view runs with the caller's rights
-- (security_invoker) and adds no access. Demo-store products are left out: their price is whatever
-- the admin slider says. LLM reads are left out too, as everywhere a price matters (§4).
-- Apply by hand in the SQL Editor (supabase/README.md).

create view public.watched_products with (security_invoker = true) as
select
  p.id,
  p.store,
  p.title,
  p.url,
  f.observed_at as first_at,
  f.price       as first_price,  -- kuruş
  l.observed_at as last_at,
  l.price       as last_price    -- kuruş
from products p
cross join lateral (
  select o.price, o.observed_at
  from price_observations o
  where o.product_id = p.id
    and o.currency = 'TRY'
    and o.source <> 'llm'
    and o.observed_at >= now() - interval '30 days'
  order by o.observed_at asc
  limit 1
) f
cross join lateral (
  select o.price, o.observed_at
  from price_observations o
  where o.product_id = p.id
    and o.currency = 'TRY'
    and o.source <> 'llm'
  order by o.observed_at desc
  limit 1
) l
where p.active
  and p.store in ('vatan', 'mediamarkt', 'amazon')
  and l.observed_at >= now() - interval '3 days'          -- still being read
  and l.observed_at::date > f.observed_at::date;          -- at least two days to compare

grant select on public.watched_products to anon, authenticated;
