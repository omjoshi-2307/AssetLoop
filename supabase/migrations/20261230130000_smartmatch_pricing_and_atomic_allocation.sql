-- Explicit listing price units and serialized approval/allocation.
-- Legacy RENT listings retain per_booking pricing; SELL/REUSE are per_unit.

alter table public.asset_listings
  add column if not exists price_unit text not null default 'per_booking';

update public.asset_listings
set price_unit = 'per_unit'
where path in ('SELL', 'REUSE');

-- Prior approvals did not decrement SELL/REUSE stock. Reconcile their committed units once.
update public.asset_listings l
set available_quantity = greatest(
  0,
  l.available_quantity - coalesce((
    select sum(r.quantity)::integer
    from public.asset_requests r
    where r.asset_id = l.id and r.status = 'approved'
  ), 0)
)
where l.path in ('SELL', 'REUSE');

alter table public.asset_listings
  drop constraint if exists asset_listings_price_unit_check;

alter table public.asset_listings
  add constraint asset_listings_price_unit_check
  check (
    (path = 'RENT' and price_unit in ('per_day', 'per_week', 'per_30_days', 'per_booking'))
    or (path in ('SELL', 'REUSE') and price_unit = 'per_unit')
  );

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

create or replace function public.approve_asset_request(
  p_asset_id uuid,
  p_request_id uuid
)
returns public.asset_requests
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  v_asset public.asset_listings%rowtype;
  v_request public.asset_requests%rowtype;
  v_item public.requirement_items%rowtype;
  v_requirement public.requirements%rowtype;
  v_required integer;
  v_approved integer;
  v_available integer;
  v_approved_cost numeric(14,2);
  v_request_cost numeric(14,2);
  v_budget numeric(14,2);
  v_days integer;
  v_periods integer;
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

  if v_request.status <> 'pending' then
    raise exception using errcode = 'P0001', message = 'This request is no longer pending.';
  end if;

  select * into v_requirement
  from public.requirements
  where id = v_request.requirement_id;

  if not found then
    raise exception using errcode = 'P0001', message = 'Requirement not found.';
  end if;

  if v_request.start_date <> v_requirement.start_date
     or v_request.end_date <> v_requirement.end_date
     or v_request.start_date < v_asset.available_from
     or v_request.end_date > v_asset.available_to then
    raise exception using errcode = 'P0001', message = 'The request dates are outside the listing or requirement window.';
  end if;

  if v_asset.status <> 'active' then
    raise exception using errcode = 'P0001', message = 'This listing is not active.';
  end if;

  if v_request.requirement_item_id is not null then
    select * into v_item
    from public.requirement_items
    where id = v_request.requirement_item_id
      and requirement_id = v_request.requirement_id
    for update;

    if not found then
      raise exception using errcode = 'P0001', message = 'Requirement item not found.';
    end if;

    if v_asset.path <> v_item.path
       or v_asset.category <> v_item.category
       or trim(v_asset.currency) <> trim(v_item.currency) then
      raise exception using errcode = 'P0001', message = 'The listing no longer satisfies this requirement item.';
    end if;

    if v_item.condition <> 'Any' and
      (case v_asset.condition when 'New' then 4 when 'Good' then 3 when 'Fair' then 2 else 1 end)
      < (case v_item.condition when 'New' then 4 when 'Good' then 3 when 'Fair' then 2 else 1 end) then
      raise exception using errcode = 'P0001', message = 'The listing condition is below the required minimum.';
    end if;

    v_required := v_item.quantity;
    v_budget := v_item.budget;
    select coalesce(sum(quantity), 0)::integer into v_approved
    from public.asset_requests
    where requirement_item_id = v_item.id and status = 'approved';
    select coalesce(sum(
      ar.quantity * al.price *
      case
        when al.path <> 'RENT' or al.price_unit = 'per_unit' then 1
        when al.price_unit = 'per_day' then (ar.end_date - ar.start_date + 1)
        when al.price_unit = 'per_week' then ceil((ar.end_date - ar.start_date + 1)::numeric / 7)
        when al.price_unit = 'per_30_days' then ceil((ar.end_date - ar.start_date + 1)::numeric / 30)
        else 1
      end
    ), 0)::numeric(14,2) into v_approved_cost
    from public.asset_requests ar
    join public.asset_listings al on al.id = ar.asset_id
    where ar.requirement_item_id = v_item.id and ar.status = 'approved';
  else
    if v_asset.path <> v_requirement.path
       or v_asset.category <> v_requirement.category
       or trim(v_asset.currency) <> trim(v_requirement.currency) then
      raise exception using errcode = 'P0001', message = 'The listing no longer satisfies the requirement.';
    end if;

    if v_requirement.condition <> 'Any' and
      (case v_asset.condition when 'New' then 4 when 'Good' then 3 when 'Fair' then 2 else 1 end)
      < (case v_requirement.condition when 'New' then 4 when 'Good' then 3 when 'Fair' then 2 else 1 end) then
      raise exception using errcode = 'P0001', message = 'The listing condition is below the required minimum.';
    end if;

    perform 1 from public.requirements where id = v_requirement.id for update;
    v_required := v_requirement.quantity;
    v_budget := v_requirement.budget;
    select coalesce(sum(quantity), 0)::integer into v_approved
    from public.asset_requests
    where requirement_id = v_requirement.id
      and requirement_item_id is null
      and status = 'approved';
    select coalesce(sum(
      ar.quantity * al.price *
      case
        when al.path <> 'RENT' or al.price_unit = 'per_unit' then 1
        when al.price_unit = 'per_day' then (ar.end_date - ar.start_date + 1)
        when al.price_unit = 'per_week' then ceil((ar.end_date - ar.start_date + 1)::numeric / 7)
        when al.price_unit = 'per_30_days' then ceil((ar.end_date - ar.start_date + 1)::numeric / 30)
        else 1
      end
    ), 0)::numeric(14,2) into v_approved_cost
    from public.asset_requests ar
    join public.asset_listings al on al.id = ar.asset_id
    where ar.requirement_id = v_requirement.id
      and ar.requirement_item_id is null
      and ar.status = 'approved';
  end if;

  if v_approved + v_request.quantity > v_required then
    raise exception using errcode = 'P0001',
      message = format('Only %s more unit(s) can be approved for this requirement item.', greatest(0, v_required - v_approved));
  end if;

  v_days := v_request.end_date - v_request.start_date + 1;
  v_periods := case
    when v_asset.path <> 'RENT' or v_asset.price_unit = 'per_unit' then 1
    when v_asset.price_unit = 'per_day' then v_days
    when v_asset.price_unit = 'per_week' then ceil(v_days::numeric / 7)::integer
    when v_asset.price_unit = 'per_30_days' then ceil(v_days::numeric / 30)::integer
    else 1
  end;
  v_request_cost := v_request.quantity * v_asset.price * v_periods;

  if v_budget is not null and v_approved_cost + v_request_cost > v_budget then
    raise exception using errcode = 'P0001',
      message = 'Approving this request would exceed the requirement budget for the selected period.';
  end if;

  if v_asset.path = 'RENT' then
    v_available := public.calculate_asset_available_quantity(
      p_asset_id, v_request.start_date, v_request.end_date
    );
    if v_request.quantity > v_available then
      raise exception using errcode = 'P0001', message = 'Insufficient rental inventory for these dates.';
    end if;

    insert into public.bookings (
      request_id, asset_id, requirement_id, quantity,
      start_date, end_date, status
    ) values (
      v_request.id, v_asset.id, v_request.requirement_id, v_request.quantity,
      v_request.start_date, v_request.end_date, 'upcoming'
    )
    returning * into v_booking;
  else
    if v_request.quantity > v_asset.available_quantity then
      raise exception using errcode = 'P0001', message = 'Insufficient unallocated inventory.';
    end if;

    update public.asset_listings
    set available_quantity = available_quantity - v_request.quantity
    where id = v_asset.id;
  end if;

  update public.asset_requests
  set status = 'approved'
  where id = v_request.id and status = 'pending'
  returning * into v_request;

  if not found then
    raise exception using errcode = 'P0001', message = 'This request was already processed.';
  end if;

  return v_request;
end;
$function$;

revoke all on function public.approve_asset_request(uuid, uuid)
  from public, anon, authenticated;
grant execute on function public.approve_asset_request(uuid, uuid)
  to service_role;

-- Keep owner-side edits aligned with the new explicit pricing model.
drop function if exists public.update_owner_asset_listing(uuid, text, text, text, text, text, text, numeric, text, date, date, text);

create function public.update_owner_asset_listing(
  p_asset_id uuid,
  p_expected_token_hash text,
  p_title text,
  p_description text,
  p_category text,
  p_condition text,
  p_location text,
  p_price numeric,
  p_currency text,
  p_price_unit text,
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
  select * into v_asset from public.asset_listings where id = p_asset_id for update;
  if not found then raise exception using errcode = 'P0001', message = 'Listing not found.'; end if;
  if v_asset.owner_access_token_hash is distinct from p_expected_token_hash then
    raise exception using errcode = 'P0001', message = 'The owner key is no longer valid.';
  end if;

  if p_title is null or char_length(btrim(p_title)) not between 3 and 120
     or p_description is null or char_length(btrim(p_description)) not between 1 and 3000
     or p_category is null or char_length(btrim(p_category)) not between 1 and 80
     or p_condition is null or p_condition not in ('New', 'Good', 'Fair', 'Needs repair')
     or p_location is null or char_length(btrim(p_location)) not between 2 and 160
     or p_price is null or p_price < 0
     or p_currency is null or p_currency !~ '^[A-Z]{3} is null or p_available_to is null or p_available_to < p_available_from
     or p_status is null or p_status not in ('active', 'paused', 'closed')
     or (v_asset.path = 'RENT' and (p_price <= 0 or p_price_unit not in ('per_day', 'per_week', 'per_30_days', 'per_booking')))
     or (v_asset.path in ('SELL', 'REUSE') and p_price_unit <> 'per_unit') then
    raise exception using errcode = 'P0001', message = 'The listing contains invalid fields.';
  end if;

  select exists (
    select 1 from public.bookings b
    where b.asset_id = p_asset_id and b.status in ('upcoming', 'active')
      and (b.start_date < p_available_from or b.end_date > p_available_to)
  ) into v_booking_conflict;
  if v_booking_conflict then
    raise exception using errcode = 'P0001', message = 'Availability dates cannot exclude an upcoming or active booking.';
  end if;

  if p_status <> 'active' then
    select exists (
      select 1 from public.asset_requests r
      where r.asset_id = p_asset_id and r.status in ('pending', 'approved')
        and not exists (select 1 from public.bookings b where b.request_id = r.id)
    ) into v_unresolved_requests;
    if v_unresolved_requests then
      raise exception using errcode = 'P0001', message = 'Resolve pending or unbooked approved requests before pausing or closing this listing.';
    end if;
  end if;

  if p_status = 'closed' and exists (
    select 1 from public.bookings b
    where b.asset_id = p_asset_id and b.status in ('upcoming', 'active')
  ) then
    raise exception using errcode = 'P0001', message = 'A listing with upcoming or active bookings cannot be closed.';
  end if;

  if v_asset.title is distinct from p_title then v_changed_fields := array_append(v_changed_fields, 'title'); end if;
  if v_asset.description is distinct from p_description then v_changed_fields := array_append(v_changed_fields, 'description'); end if;
  if v_asset.category is distinct from p_category then v_changed_fields := array_append(v_changed_fields, 'category'); end if;
  if v_asset.condition is distinct from p_condition then v_changed_fields := array_append(v_changed_fields, 'condition'); end if;
  if v_asset.location is distinct from p_location then v_changed_fields := array_append(v_changed_fields, 'location'); end if;
  if v_asset.price is distinct from p_price then v_changed_fields := array_append(v_changed_fields, 'price'); end if;
  if v_asset.currency is distinct from p_currency then v_changed_fields := array_append(v_changed_fields, 'currency'); end if;
  if v_asset.price_unit is distinct from p_price_unit then v_changed_fields := array_append(v_changed_fields, 'price_unit'); end if;
  if v_asset.available_from is distinct from p_available_from then v_changed_fields := array_append(v_changed_fields, 'available_from'); end if;
  if v_asset.available_to is distinct from p_available_to then v_changed_fields := array_append(v_changed_fields, 'available_to'); end if;
  if v_asset.status is distinct from p_status then v_changed_fields := array_append(v_changed_fields, 'status'); end if;

  update public.asset_listings
  set title = btrim(p_title), description = btrim(p_description), category = btrim(p_category),
      condition = p_condition, location = btrim(p_location), price = p_price,
      currency = p_currency, price_unit = p_price_unit,
      available_from = p_available_from, available_to = p_available_to, status = p_status
  where id = p_asset_id returning * into v_asset;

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

revoke all on function public.update_owner_asset_listing(uuid, text, text, text, text, text, text, numeric, text, text, date, date, text)
  from public, anon, authenticated;
grant execute on function public.update_owner_asset_listing(uuid, text, text, text, text, text, text, numeric, text, text, date, date, text)
  to service_role;

     or p_price_unit is null
     or p_available_from is null or p_available_to is null or p_available_to < p_available_from
     or p_status is null or p_status not in ('active', 'paused', 'closed')
     or (v_asset.path = 'RENT' and (p_price <= 0 or p_price_unit not in ('per_day', 'per_week', 'per_30_days', 'per_booking')))
     or (v_asset.path in ('SELL', 'REUSE') and p_price_unit <> 'per_unit') then
    raise exception using errcode = 'P0001', message = 'The listing contains invalid fields.';
  end if;

  select exists (
    select 1 from public.bookings b
    where b.asset_id = p_asset_id and b.status in ('upcoming', 'active')
      and (b.start_date < p_available_from or b.end_date > p_available_to)
  ) into v_booking_conflict;
  if v_booking_conflict then
    raise exception using errcode = 'P0001', message = 'Availability dates cannot exclude an upcoming or active booking.';
  end if;

  if p_status <> 'active' then
    select exists (
      select 1 from public.asset_requests r
      where r.asset_id = p_asset_id and r.status in ('pending', 'approved')
        and not exists (select 1 from public.bookings b where b.request_id = r.id)
    ) into v_unresolved_requests;
    if v_unresolved_requests then
      raise exception using errcode = 'P0001', message = 'Resolve pending or unbooked approved requests before pausing or closing this listing.';
    end if;
  end if;

  if p_status = 'closed' and exists (
    select 1 from public.bookings b
    where b.asset_id = p_asset_id and b.status in ('upcoming', 'active')
  ) then
    raise exception using errcode = 'P0001', message = 'A listing with upcoming or active bookings cannot be closed.';
  end if;

  if v_asset.title is distinct from p_title then v_changed_fields := array_append(v_changed_fields, 'title'); end if;
  if v_asset.description is distinct from p_description then v_changed_fields := array_append(v_changed_fields, 'description'); end if;
  if v_asset.category is distinct from p_category then v_changed_fields := array_append(v_changed_fields, 'category'); end if;
  if v_asset.condition is distinct from p_condition then v_changed_fields := array_append(v_changed_fields, 'condition'); end if;
  if v_asset.location is distinct from p_location then v_changed_fields := array_append(v_changed_fields, 'location'); end if;
  if v_asset.price is distinct from p_price then v_changed_fields := array_append(v_changed_fields, 'price'); end if;
  if v_asset.currency is distinct from p_currency then v_changed_fields := array_append(v_changed_fields, 'currency'); end if;
  if v_asset.price_unit is distinct from p_price_unit then v_changed_fields := array_append(v_changed_fields, 'price_unit'); end if;
  if v_asset.available_from is distinct from p_available_from then v_changed_fields := array_append(v_changed_fields, 'available_from'); end if;
  if v_asset.available_to is distinct from p_available_to then v_changed_fields := array_append(v_changed_fields, 'available_to'); end if;
  if v_asset.status is distinct from p_status then v_changed_fields := array_append(v_changed_fields, 'status'); end if;

  update public.asset_listings
  set title = btrim(p_title), description = btrim(p_description), category = btrim(p_category),
      condition = p_condition, location = btrim(p_location), price = p_price,
      currency = p_currency, price_unit = p_price_unit,
      available_from = p_available_from, available_to = p_available_to, status = p_status
  where id = p_asset_id returning * into v_asset;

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

revoke all on function public.update_owner_asset_listing(uuid, text, text, text, text, text, text, numeric, text, text, date, date, text)
  from public, anon, authenticated;
grant execute on function public.update_owner_asset_listing(uuid, text, text, text, text, text, text, numeric, text, text, date, date, text)
  to service_role;
