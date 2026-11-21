-- Shadow mode (docs/INTERFACES.md §10): real-store purchases that testers record from the
-- extension popup. Self-reported, never a policy. Only product, price, date and category (KVKK).
create table shadow_purchases (
  id            bigint generated always as identity primary key,
  user_id       uuid not null default auth.uid() references users(id) on delete cascade,
  store         text not null check (store in ('vatan', 'mediamarkt', 'hepsiburada')),
  product_url   text not null check (product_url ~ '^https://' and length(product_url) <= 1000),
  title         text check (length(title) <= 300),
  paid_price    bigint not null check (paid_price > 0), -- kuruş, what the tester says they paid
  page_price    bigint check (page_price > 0),          -- kuruş, on the page when recorded; may be null (Vatan)
  currency      text not null default 'TRY' check (currency = 'TRY'),
  category      text check (length(category) <= 300),  -- the page's own category path
  seller        text check (length(seller) <= 200),
  purchased_on  date not null default current_date,
  created_at    timestamptz not null default now(),
  unique (user_id, product_url, purchased_on)           -- one record per purchase, even on repeated clicks
);
create index shadow_purchases_user on shadow_purchases (user_id, created_at desc);
create index shadow_purchases_recent on shadow_purchases (store, created_at desc);

alter table shadow_purchases enable row level security;

create policy "insert own shadow purchases" on shadow_purchases
  for insert to authenticated with check (user_id = auth.uid());

create policy "read own shadow purchases" on shadow_purchases
  for select to authenticated using (user_id = auth.uid());
