-- Separate current-day availability from the quantity available over a requested period.

drop function if exists public.get_public_asset_listings(date, date);

create function public.get_public_asset_listings(
  p_start_date date default null,
  p_end_date date default null
)
returns table (
  id uuid,
  title text,
  description text,
  category text,
  path text,
  quantity integer,
  available_quantity integer,
  available_now_quantity integer,
  condition text,
  location text,
  price numeric,
  currency character(3),
  price_unit text,
  available_from date,
  available_to date,
  status text,
  created_at timestamptz
)
language sql
stable
security invoker
set search_path = ''
as $function$
  select
    l.id,
    l.title,
    l.description,
    l.category,
    l.path,
    l.quantity,
    public.calculate_asset_available_quantity(
      l.id,
      coalesce(p_start_date, current_date),
      coalesce(p_end_date, current_date)
    ) as available_quantity,
    public.calculate_asset_available_quantity(
      l.id,
      current_date,
      current_date
    ) as available_now_quantity,
    l.condition,
    l.location,
    l.price,
    l.currency,
    l.price_unit,
    l.available_from,
    l.available_to,
    l.status,
    l.created_at
  from public.asset_listings l
  where l.status = 'active'
    and l.available_to >= current_date
  order by l.created_at desc
  limit 100;
$function$;

revoke all on function public.get_public_asset_listings(date, date)
  from public, anon, authenticated;
grant execute on function public.get_public_asset_listings(date, date)
  to service_role;
