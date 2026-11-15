-- Demo store (demo-store/). A store we control, for the live demo.
-- Server-only: the demo-store app uses the service-role key. RLS is on with no policies,
-- so the anon key (used by web/) can't read or write these tables.
-- Products are seeded by the app on first use (demo-store/lib/seed.ts).

create table demo_products (
  id           uuid primary key default gen_random_uuid(),
  slug         text not null unique,
  name         text not null,
  brand        text not null,
  category     text not null,
  emoji        text not null default '',
  description  text not null default '',
  price        bigint not null check (price > 0),       -- current price, kuruş
  base_price   bigint not null check (base_price > 0),  -- starting price (admin "reset")
  in_stock     boolean not null default true,
  sort         int not null default 0,
  updated_at   timestamptz not null default now()
);

create table demo_orders (
  id            uuid primary key default gen_random_uuid(),
  order_no      text not null unique,
  product_id    uuid not null references demo_products(id),
  product_slug  text not null,
  product_name  text not null,
  price         bigint not null check (price > 0),      -- kuruş, price at checkout
  currency      text not null default 'TRY',
  affiliate     text,                                   -- e.g. 'cashdiff' (?aff=cashdiff)
  status        text not null default 'placed' check (status in ('placed', 'returned')),
  created_at    timestamptz not null default now()
);
create index demo_orders_created on demo_orders (created_at desc);

alter table demo_products enable row level security;
alter table demo_orders   enable row level security;
