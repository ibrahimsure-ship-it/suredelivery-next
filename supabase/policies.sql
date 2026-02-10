-- Row Level Security policies for SureDelivery

alter table public.orders enable row level security;

-- Helper expression for admin check based on auth metadata
-- In Supabase, set app_metadata.is_admin = true for admin users.

-- Public: allow inserting new orders (creating bookings)
drop policy if exists "Public can insert orders" on public.orders;
create policy "Public can insert orders"
on public.orders
for insert
to anon
with check (true);

-- Do NOT allow public (anon) selects on the orders table directly.
-- RLS with no SELECT policy means anon cannot read.

-- Authenticated admins: full access (SELECT/UPDATE/DELETE/INSERT)
drop policy if exists "Admins manage orders" on public.orders;
create policy "Admins manage orders"
on public.orders
for all
to authenticated
using (
  coalesce((auth.jwt() -> 'app_metadata' ->> 'is_admin')::boolean, false) = true
)
with check (
  coalesce((auth.jwt() -> 'app_metadata' ->> 'is_admin')::boolean, false) = true
);

-- Tracking is handled via the track_order RPC, which runs as SECURITY DEFINER.
-- We only expose limited, non-sensitive fields via that function.

