-- Schema for SureDelivery orders

create extension if not exists "pgcrypto";

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default timezone('utc'::text, now()),
  updated_at timestamptz not null default timezone('utc'::text, now()),

  -- Public-facing order code like SD-XXXXXX
  order_code text not null unique default public.generate_order_code(),

  -- Customer details
  customer_name text not null,
  phone text not null,
  email text,

  -- Delivery details
  pickup_address text not null,
  dropoff_address text not null,
  item_description text not null,
  delivery_instructions text,

  -- Status lifecycle
  status text not null default 'pending',

  -- Quoting / pricing
  quote_subtotal numeric(10, 2) default 0,
  quote_surcharge numeric(10, 2) default 0,
  quote_discount numeric(10, 2) default 0,
  quote_total numeric(10, 2) default 0,
  currency text not null default 'KES',

  -- Internal notes
  notes text
);

create index if not exists orders_order_code_idx on public.orders (order_code);
create index if not exists orders_phone_idx on public.orders (phone);
create index if not exists orders_status_idx on public.orders (status);

create or replace function public.set_orders_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc'::text, now());
  return new;
end;
$$;

drop trigger if exists set_orders_updated_at on public.orders;

create trigger set_orders_updated_at
before update on public.orders
for each row
execute procedure public.set_orders_updated_at();

