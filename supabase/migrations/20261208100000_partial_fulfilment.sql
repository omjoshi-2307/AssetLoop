-- Support supplier-by-supplier partial fulfilment of requirement items.
-- Approval is serialized on the parent item/requirement to prevent over-fulfilment.

create index if not exists asset_requests_item_status_idx
  on public.asset_requests (requirement_item_id, status)
  where requirement_item_id is not null;

create index if not exists asset_requests_legacy_status_idx
  on public.asset_requests (requirement_id, status)
  where requirement_item_id is null;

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
  v_request public.asset_requests%rowtype;
  v_asset public.asset_listings%rowtype;
  v_item public.requirement_items%rowtype;
  v_requirement public.requirements%rowtype;
  v_required integer;
  v_approved integer;
  v_approved_cost numeric(14,2);
  v_request_cost numeric(14,2);
  v_budget numeric(14,2);
begin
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

  select * into v_asset
  from public.asset_listings
  where id = p_asset_id;

  if not found then
    raise exception using errcode = 'P0001', message = 'Listing not found.';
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

    v_required := v_item.quantity;
    v_budget := v_item.budget;
    select coalesce(sum(quantity), 0)::integer
      into v_approved
    from public.asset_requests
    where requirement_item_id = v_item.id
      and status = 'approved';
    select coalesce(sum(ar.quantity * al.price), 0)::numeric(14,2)
      into v_approved_cost
    from public.asset_requests ar
    join public.asset_listings al on al.id = ar.asset_id
    where ar.requirement_item_id = v_item.id
      and ar.status = 'approved';
  else
    select * into v_requirement
    from public.requirements
    where id = v_request.requirement_id
    for update;

    if not found then
      raise exception using errcode = 'P0001', message = 'Requirement not found.';
    end if;

    v_required := v_requirement.quantity;
    v_budget := v_requirement.budget;
    select coalesce(sum(quantity), 0)::integer
      into v_approved
    from public.asset_requests
    where requirement_id = v_requirement.id
      and requirement_item_id is null
      and status = 'approved';
    select coalesce(sum(ar.quantity * al.price), 0)::numeric(14,2)
      into v_approved_cost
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

  v_request_cost := v_request.quantity * v_asset.price;
  if v_budget is not null and v_approved_cost + v_request_cost > v_budget then
    raise exception using errcode = 'P0001',
      message = 'Approving this request would exceed the requirement item budget.';
  end if;

  update public.asset_requests
  set status = 'approved'
  where id = v_request.id
    and status = 'pending'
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
