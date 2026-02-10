-- Functions and RPCs for SureDelivery

-- Generate public order code like SD-XXXXXX without I/O/1/0 characters
create or replace function public.generate_order_code()
returns text
language plpgsql
as $$
declare
  chars text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  result text := 'SD-';
  i int;
begin
  for i in 1..6 loop
    result := result || substr(chars, floor(random() * length(chars) + 1)::int, 1);
  end loop;

  return result;
end;
$$;

-- Public tracking RPC; exposes only safe fields
create or replace function public.track_order(p_order_code text)
returns table (
  order_code text,
  status text,
  item_summary text,
  quote_total numeric,
  notes text,
  created_at timestamptz,
  customer_name text
)
language sql
security definer
set search_path = public
as $$
  select
    o.order_code,
    o.status,
    o.item_description as item_summary,
    o.quote_total as quote_total,
    coalesce(o.notes, '') as notes,
    o.created_at,
    o.customer_name
  from public.orders o
  where o.order_code = p_order_code;
$$;

grant execute on function public.track_order(text) to anon, authenticated;

