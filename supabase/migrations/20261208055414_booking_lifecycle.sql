-- Atomic booking creation and owner-controlled booking lifecycle.
-- All RPC functions are callable only by the server-side service_role.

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
  v_reserved bigint;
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

  select coalesce(sum(b.quantity), 0) into v_reserved
  from public.bookings b
  where b.asset_id = p_asset_id
    and b.status in ('upcoming', 'active')
    and daterange(b.start_date, b.end_date, '[]')
        && daterange(v_request.start_date, v_request.end_date, '[]');

  if v_reserved + v_request.quantity > v_asset.quantity then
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

create or replace function public.update_owner_booking_status(
  p_asset_id uuid,
  p_booking_id uuid,
  p_next_status text
)
returns public.bookings
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_asset public.asset_listings%rowtype;
  v_booking public.bookings%rowtype;
begin
  select * into v_asset
  from public.asset_listings
  where id = p_asset_id
  for update;

  if not found then
    raise exception using errcode = 'P0001', message = 'Listing not found.';
  end if;

  select * into v_booking
  from public.bookings
  where id = p_booking_id and asset_id = p_asset_id
  for update;

  if not found then
    raise exception using errcode = 'P0001', message = 'Booking does not belong to this listing.';
  end if;

  if p_next_status = 'active'
     and v_booking.status = 'upcoming'
     and current_date between v_booking.start_date and v_booking.end_date then
    update public.bookings set status = 'active' where id = v_booking.id
    returning * into v_booking;
  elsif p_next_status = 'completed'
     and v_booking.status in ('upcoming', 'active')
     and current_date > v_booking.end_date then
    update public.bookings set status = 'completed' where id = v_booking.id
    returning * into v_booking;
  elsif p_next_status = 'cancelled'
     and v_booking.status = 'upcoming'
     and current_date < v_booking.start_date then
    update public.bookings set status = 'cancelled' where id = v_booking.id
    returning * into v_booking;
  else
    raise exception using errcode = 'P0001', message = 'This booking cannot make that status transition at the current date.';
  end if;

  return v_booking;
end;
$$;

revoke all on function public.create_booking_for_approved_request(uuid, uuid) from public, anon, authenticated;
revoke all on function public.update_owner_booking_status(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.create_booking_for_approved_request(uuid, uuid) to service_role;
grant execute on function public.update_owner_booking_status(uuid, uuid, text) to service_role;
