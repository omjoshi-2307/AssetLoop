-- Keep booking allocation consistent with the date-range availability calculation.
-- The previous SUM of every overlapping booking was overly conservative when
-- reservations overlap the requested window but not one another.

create or replace function public.create_booking_for_approved_request(
  p_asset_id uuid,
  p_request_id uuid
)
returns public.bookings
language plpgsql
security invoker
set search_path = ''
as $function$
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

  if v_request.start_date < v_asset.available_from
     or v_request.end_date > v_asset.available_to then
    raise exception using errcode = 'P0001', message = 'The requested dates are outside listing availability.';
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
$function$;

revoke all on function public.create_booking_for_approved_request(uuid, uuid)
  from public, anon, authenticated;
grant execute on function public.create_booking_for_approved_request(uuid, uuid)
  to service_role;