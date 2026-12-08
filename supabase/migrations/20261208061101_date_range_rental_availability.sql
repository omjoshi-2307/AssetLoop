-- Date-range-aware rental availability. Availability is the minimum free quantity
-- across every day in the requested inclusive date range.

create or replace function public.calculate_asset_available_quantity(
  p_asset_id uuid,
  p_start_date date,
  p_end_date date
)
returns integer
language sql
stable
security invoker
set search_path = ''
as $function$
  with listing as (
    select id, path, quantity, available_quantity, available_from, available_to
    from public.asset_listings
    where id = p_asset_id
  ),
  events as (
    select greatest(b.start_date, p_start_date) as event_date,
           b.quantity::bigint as delta,
           1 as event_order
    from public.bookings b
    where b.asset_id = p_asset_id
      and b.status in ('upcoming', 'active')
      and b.start_date <= p_end_date
      and b.end_date >= p_start_date

    union all

    select least(b.end_date, p_end_date) + 1 as event_date,
           -b.quantity::bigint as delta,
           0 as event_order
    from public.bookings b
    where b.asset_id = p_asset_id
      and b.status in ('upcoming', 'active')
      and b.start_date <= p_end_date
      and b.end_date >= p_start_date
  ),
  occupancy as (
    select sum(delta) over (
      order by event_date, event_order
      rows between unbounded preceding and current row
    ) as reserved_quantity
    from events
  )
  select case
    when p_start_date is null or p_end_date is null or p_end_date < p_start_date then 0
    when p_start_date < l.available_from or p_end_date > l.available_to then 0
    when l.path <> 'RENT' then l.available_quantity
    else greatest(
      0,
      l.quantity - coalesce((select max(reserved_quantity) from occupancy), 0)::integer
    )
  end
  from listing l;
$function$;

create or replace function public.get_public_asset_listings(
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
  condition text,
  location text,
  price numeric,
  currency character(3),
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
    case
      when l.path = 'RENT' then public.calculate_asset_available_quantity(
        l.id,
        coalesce(p_start_date, greatest(current_date, l.available_from)),
        coalesce(p_end_date, l.available_to)
      )
      else l.available_quantity
    end as available_quantity,
    l.condition,
    l.location,
    l.price,
    l.currency,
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

revoke all on function public.calculate_asset_available_quantity(uuid, date, date)
  from public, anon, authenticated;
revoke all on function public.get_public_asset_listings(date, date)
  from public, anon, authenticated;
grant execute on function public.calculate_asset_available_quantity(uuid, date, date)
  to service_role;
grant execute on function public.get_public_asset_listings(date, date)
  to service_role;

create or replace function public.create_booking_for_approved_request(
  p_asset_id uuid,
  p_request_id uuid
)
returns public.bookings
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_asset public.asset_listings%rowtype;
  v_request public.asset_requests%rowtype;
  v_existing public.bookings%rowtype;
  v_available integer;
  v_booking public.bookings%rowtype;
begin
  select * into v_asset
  from public.asset_listings
  where id = p_asset_id
  for update;

  if not found then
    raise exception using errcode = 'P0001', message = 'Listing not found.';
  end if;

  select * into v_request
  from public.asset_requests
  where id = p_request_id and asset_id = p_asset_id
  for update;

  if not found then
    raise exception using errcode = 'P0001', message = 'Request does not belong to this listing.';
  end if;

  select * into v_existing
  from public.bookings
  where request_id = p_request_id;

  if found then
    return v_existing;
  end if;

  if v_request.status <> 'approved' then
    raise exception using errcode = 'P0001', message = 'Only approved requests can become bookings.';
  end if;

  if v_asset.path <> 'RENT' then
    raise exception using errcode = 'P0001', message = 'Bookings are available only for rental listings.';
  end if;

  if v_asset.status <> 'active' then
    raise exception using errcode = 'P0001', message = 'This listing is not active.';
  end if;

  v_available := public.calculate_asset_available_quantity(
    p_asset_id, v_request.start_date, v_request.end_date
  );

  if v_request.quantity > v_available then
    raise exception using errcode = 'P0001', message = 'Insufficient inventory for these dates.';
  end if;

  insert into public.bookings (
    request_id, asset_id, requirement_id, quantity,
    start_date, end_date, status
  ) values (
    v_request.id, v_asset.id, v_request.requirement_id, v_request.quantity,
    v_request.start_date, v_request.end_date, 'upcoming'
  )
  returning * into v_booking;

  return v_booking;
end;
$$;

revoke all on function public.create_booking_for_approved_request(uuid, uuid)
  from public, anon, authenticated;
grant execute on function public.create_booking_for_approved_request(uuid, uuid)
  to service_role;
