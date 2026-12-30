-- Owner-controlled listing lifecycle and auditable management history.
-- All management operations are executed through server-side service_role RPC calls.

create table public.asset_listing_events (
  id uuid primary key default gen_random_uuid(),
  asset_id uuid not null references public.asset_listings(id) on delete restrict,
  event_type text not null,
  changed_fields text[] not null default '{}',
  created_at timestamptz not null default now(),
  constraint asset_listing_events_type_check
    check (event_type in ('listing_updated', 'listing_paused', 'listing_activated', 'listing_closed', 'owner_key_rotated'))
);

create index asset_listing_events_asset_created_idx
  on public.asset_listing_events (asset_id, created_at desc);

alter table public.asset_listing_events enable row level security;
grant all privileges on table public.asset_listing_events to service_role;

create or replace function public.update_owner_asset_listing(
  p_asset_id uuid,
  p_expected_token_hash text,
  p_title text,
  p_description text,
  p_category text,
  p_condition text,
  p_location text,
  p_price numeric,
  p_currency text,
  p_available_from date,
  p_available_to date,
  p_status text
)
returns public.asset_listings
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  v_asset public.asset_listings%rowtype;
  v_booking_conflict boolean;
  v_unresolved_requests boolean;
  v_event_type text;
  v_changed_fields text[] := '{}';
begin
  select * into v_asset
  from public.asset_listings
  where id = p_asset_id
  for update;

  if not found then
    raise exception using errcode = 'P0001', message = 'Listing not found.';
  end if;

  if v_asset.owner_access_token_hash is distinct from p_expected_token_hash then
    raise exception using errcode = 'P0001', message = 'The owner key is no longer valid.';
  end if;

  if p_title is null or char_length(btrim(p_title)) not between 3 and 120
     or p_description is null or char_length(btrim(p_description)) not between 1 and 3000
     or p_category is null or char_length(btrim(p_category)) not between 1 and 80
     or p_condition is null or p_condition not in ('New', 'Good', 'Fair', 'Needs repair')
     or p_location is null or char_length(btrim(p_location)) not between 2 and 160
     or p_price is null or p_price < 0
     or p_currency is null or p_currency !~ '^[A-Z]{3}
    raise exception using errcode = 'P0001', message = 'The listing contains invalid fields.';
  end if;

  if v_asset.path = 'RENT' and p_price <= 0 then
    raise exception using errcode = 'P0001', message = 'Rental listings require a positive price.';
  end if;

  select exists (
    select 1 from public.bookings b
    where b.asset_id = p_asset_id
      and b.status in ('upcoming', 'active')
      and (b.start_date < p_available_from or b.end_date > p_available_to)
  ) into v_booking_conflict;

  if v_booking_conflict then
    raise exception using errcode = 'P0001',
      message = 'Availability dates cannot exclude an upcoming or active booking.';
  end if;

  if p_status <> 'active' then
    select exists (
      select 1 from public.asset_requests r
      where r.asset_id = p_asset_id
        and r.status in ('pending', 'approved')
        and not exists (select 1 from public.bookings b where b.request_id = r.id)
    ) into v_unresolved_requests;

    if v_unresolved_requests then
      raise exception using errcode = 'P0001',
        message = 'Resolve pending or unbooked approved requests before pausing or closing this listing.';
    end if;
  end if;

  if p_status = 'closed' and exists (
    select 1 from public.bookings b
    where b.asset_id = p_asset_id and b.status in ('upcoming', 'active')
  ) then
    raise exception using errcode = 'P0001',
      message = 'A listing with upcoming or active bookings cannot be closed.';
  end if;

  if v_asset.title is distinct from p_title then v_changed_fields := array_append(v_changed_fields, 'title'); end if;
  if v_asset.description is distinct from p_description then v_changed_fields := array_append(v_changed_fields, 'description'); end if;
  if v_asset.category is distinct from p_category then v_changed_fields := array_append(v_changed_fields, 'category'); end if;
  if v_asset.condition is distinct from p_condition then v_changed_fields := array_append(v_changed_fields, 'condition'); end if;
  if v_asset.location is distinct from p_location then v_changed_fields := array_append(v_changed_fields, 'location'); end if;
  if v_asset.price is distinct from p_price then v_changed_fields := array_append(v_changed_fields, 'price'); end if;
  if v_asset.currency is distinct from p_currency then v_changed_fields := array_append(v_changed_fields, 'currency'); end if;
  if v_asset.available_from is distinct from p_available_from then v_changed_fields := array_append(v_changed_fields, 'available_from'); end if;
  if v_asset.available_to is distinct from p_available_to then v_changed_fields := array_append(v_changed_fields, 'available_to'); end if;
  if v_asset.status is distinct from p_status then v_changed_fields := array_append(v_changed_fields, 'status'); end if;

  update public.asset_listings
  set title = btrim(p_title),
      description = btrim(p_description),
      category = btrim(p_category),
      condition = p_condition,
      location = btrim(p_location),
      price = p_price,
      currency = p_currency,
      available_from = p_available_from,
      available_to = p_available_to,
      status = p_status
  where id = p_asset_id
  returning * into v_asset;

  if cardinality(v_changed_fields) > 0 then
    v_event_type := case
      when v_asset.status = 'closed' then 'listing_closed'
      when v_asset.status = 'paused' then 'listing_paused'
      when v_asset.status = 'active' and 'status' = any(v_changed_fields) then 'listing_activated'
      else 'listing_updated'
    end;

    insert into public.asset_listing_events (asset_id, event_type, changed_fields)
    values (p_asset_id, v_event_type, v_changed_fields);
  end if;

  return v_asset;
end;
$function$;

create or replace function public.rotate_owner_asset_key(
  p_asset_id uuid,
  p_expected_token_hash text,
  p_new_token_hash text
)
returns void
language plpgsql
security invoker
set search_path = ''
as $function$
begin
  if p_new_token_hash is null or p_new_token_hash !~ '^[a-f0-9]{64}$' then
    raise exception using errcode = 'P0001', message = 'A valid owner-key hash is required.';
  end if;

  perform 1 from public.asset_listings
  where id = p_asset_id and owner_access_token_hash = p_expected_token_hash
  for update;
  if not found then
    raise exception using errcode = 'P0001', message = 'The owner key is no longer valid.';
  end if;

  update public.asset_listings
  set owner_access_token_hash = p_new_token_hash
  where id = p_asset_id and owner_access_token_hash = p_expected_token_hash;

  insert into public.asset_listing_events (asset_id, event_type, changed_fields)
  values (p_asset_id, 'owner_key_rotated', array['owner_access_key']);
end;
$function$;

revoke all on function public.update_owner_asset_listing(uuid, text, text, text, text, text, text, numeric, text, date, date, text)
  from public, anon, authenticated;
revoke all on function public.rotate_owner_asset_key(uuid, text, text)
  from public, anon, authenticated;
grant execute on function public.update_owner_asset_listing(uuid, text, text, text, text, text, text, numeric, text, date, date, text)
  to service_role;
grant execute on function public.rotate_owner_asset_key(uuid, text, text)
  to service_role;

     or p_available_from is null or p_available_to is null or p_available_to < p_available_from
     or p_status is null or p_status not in ('active', 'paused', 'closed') then
    raise exception using errcode = 'P0001', message = 'The listing contains invalid fields.';
  end if;

  if v_asset.path = 'RENT' and p_price <= 0 then
    raise exception using errcode = 'P0001', message = 'Rental listings require a positive price.';
  end if;

  select exists (
    select 1 from public.bookings b
    where b.asset_id = p_asset_id
      and b.status in ('upcoming', 'active')
      and (b.start_date < p_available_from or b.end_date > p_available_to)
  ) into v_booking_conflict;

  if v_booking_conflict then
    raise exception using errcode = 'P0001',
      message = 'Availability dates cannot exclude an upcoming or active booking.';
  end if;

  if p_status <> 'active' then
    select exists (
      select 1 from public.asset_requests r
      where r.asset_id = p_asset_id
        and r.status in ('pending', 'approved')
        and not exists (select 1 from public.bookings b where b.request_id = r.id)
    ) into v_unresolved_requests;

    if v_unresolved_requests then
      raise exception using errcode = 'P0001',
        message = 'Resolve pending or unbooked approved requests before pausing or closing this listing.';
    end if;
  end if;

  if p_status = 'closed' and exists (
    select 1 from public.bookings b
    where b.asset_id = p_asset_id and b.status in ('upcoming', 'active')
  ) then
    raise exception using errcode = 'P0001',
      message = 'A listing with upcoming or active bookings cannot be closed.';
  end if;

  if v_asset.title is distinct from p_title then v_changed_fields := array_append(v_changed_fields, 'title'); end if;
  if v_asset.description is distinct from p_description then v_changed_fields := array_append(v_changed_fields, 'description'); end if;
  if v_asset.category is distinct from p_category then v_changed_fields := array_append(v_changed_fields, 'category'); end if;
  if v_asset.condition is distinct from p_condition then v_changed_fields := array_append(v_changed_fields, 'condition'); end if;
  if v_asset.location is distinct from p_location then v_changed_fields := array_append(v_changed_fields, 'location'); end if;
  if v_asset.price is distinct from p_price then v_changed_fields := array_append(v_changed_fields, 'price'); end if;
  if v_asset.currency is distinct from p_currency then v_changed_fields := array_append(v_changed_fields, 'currency'); end if;
  if v_asset.available_from is distinct from p_available_from then v_changed_fields := array_append(v_changed_fields, 'available_from'); end if;
  if v_asset.available_to is distinct from p_available_to then v_changed_fields := array_append(v_changed_fields, 'available_to'); end if;
  if v_asset.status is distinct from p_status then v_changed_fields := array_append(v_changed_fields, 'status'); end if;

  update public.asset_listings
  set title = btrim(p_title),
      description = btrim(p_description),
      category = btrim(p_category),
      condition = p_condition,
      location = btrim(p_location),
      price = p_price,
      currency = p_currency,
      available_from = p_available_from,
      available_to = p_available_to,
      status = p_status
  where id = p_asset_id
  returning * into v_asset;

  if cardinality(v_changed_fields) > 0 then
    v_event_type := case
      when v_asset.status = 'closed' then 'listing_closed'
      when v_asset.status = 'paused' then 'listing_paused'
      when v_asset.status = 'active' and 'status' = any(v_changed_fields) then 'listing_activated'
      else 'listing_updated'
    end;

    insert into public.asset_listing_events (asset_id, event_type, changed_fields)
    values (p_asset_id, v_event_type, v_changed_fields);
  end if;

  return v_asset;
end;
$function$;

create or replace function public.rotate_owner_asset_key(
  p_asset_id uuid,
  p_new_token_hash text
)
returns void
language plpgsql
security invoker
set search_path = ''
as $function$
begin
  if p_new_token_hash is null or p_new_token_hash !~ '^[a-f0-9]{64}$' then
    raise exception using errcode = 'P0001', message = 'A valid owner-key hash is required.';
  end if;

  perform 1 from public.asset_listings where id = p_asset_id for update;
  if not found then
    raise exception using errcode = 'P0001', message = 'Listing not found.';
  end if;

  update public.asset_listings
  set owner_access_token_hash = p_new_token_hash
  where id = p_asset_id;

  insert into public.asset_listing_events (asset_id, event_type, changed_fields)
  values (p_asset_id, 'owner_key_rotated', array['owner_access_key']);
end;
$function$;

revoke all on function public.update_owner_asset_listing(uuid, text, text, text, text, text, numeric, text, date, date, text)
  from public, anon, authenticated;
revoke all on function public.rotate_owner_asset_key(uuid, text)
  from public, anon, authenticated;
grant execute on function public.update_owner_asset_listing(uuid, text, text, text, text, text, numeric, text, date, date, text)
  to service_role;
grant execute on function public.rotate_owner_asset_key(uuid, text)
  to service_role;
