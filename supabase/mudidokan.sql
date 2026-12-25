-- Inventory and completed sales tables for MudiDokan.
-- Run in the Supabase SQL Editor. Client access stays behind server routes.
create table if not exists public.mudidokan_products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  sku text not null default '',
  barcode text not null default '',
  buy_price numeric(12,2) not null default 0 check (buy_price >= 0),
  sell_price numeric(12,2) not null default 0 check (sell_price >= 0),
  stock integer not null default 0 check (stock >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists mudidokan_products_sku_unique on public.mudidokan_products (lower(sku)) where sku <> '';
create unique index if not exists mudidokan_products_barcode_unique on public.mudidokan_products (barcode) where barcode <> '';

create table if not exists public.mudidokan_sales (
  id uuid primary key default gen_random_uuid(),
  sale_number text not null unique,
  total numeric(12,2) not null check (total >= 0),
  profit numeric(12,2) not null,
  created_at timestamptz not null default now()
);
create table if not exists public.mudidokan_sale_items (
  id uuid primary key default gen_random_uuid(),
  sale_id uuid not null references public.mudidokan_sales(id) on delete cascade,
  product_id uuid references public.mudidokan_products(id) on delete set null,
  product_name text not null,
  sku text not null default '',
  quantity integer not null check (quantity > 0),
  unit_price numeric(12,2) not null check (unit_price >= 0),
  unit_cost numeric(12,2) not null check (unit_cost >= 0)
);

alter table public.mudidokan_products enable row level security;
alter table public.mudidokan_sales enable row level security;
alter table public.mudidokan_sale_items enable row level security;
revoke all on public.mudidokan_products, public.mudidokan_sales, public.mudidokan_sale_items from anon, authenticated;
grant all on public.mudidokan_products, public.mudidokan_sales, public.mudidokan_sale_items to service_role;
