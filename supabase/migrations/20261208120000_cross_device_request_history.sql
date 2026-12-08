-- Cross-device requester history using a one-time bearer capability.
-- Only the SHA-256 hash is persisted; the raw key is returned once at creation.

alter table public.requirements
  add column if not exists requester_access_token_hash text;

create unique index if not exists requirements_requester_access_token_hash_idx
  on public.requirements (requester_access_token_hash)
  where requester_access_token_hash is not null;

-- Add a three-argument overload instead of replacing the existing two-argument RPC.
-- Older deployed API instances can continue creating requirements during rollout.
create or replace function public.create_requirement_with_items(
  p_requirement jsonb,
  p_items jsonb,
  p_requester_access_token_hash text
)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  v_requirement public.requirements%rowtype;
  v_item jsonb;
  v_inserted public.requirement_items%rowtype;
  v_items jsonb := '[]'::jsonb;
  v_count integer;
begin
  if jsonb_typeof(p_items) <> 'array' then
    raise exception using errcode = '22023', message = 'Requirement items must be an array.';
  end if;

  v_count := jsonb_array_length(p_items);
  if v_count < 1 or v_count > 20 then
    raise exception using errcode = '22023', message = 'A requirement must contain between 1 and 20 items.';
  end if;

  if p_requester_access_token_hash is null or p_requester_access_token_hash !~ '^[a-f0-9]{64}$' then
    raise exception using errcode = '22023', message = 'A valid requester access key hash is required.';
  end if;

  insert into public.requirements (
    title, category, path, quantity, condition, location, budget, currency,
    start_date, end_date, notes, requester_name, requester_email,
    requester_access_token_hash
  ) values (
    p_requirement->>'title',
    p_requirement->>'category',
    p_requirement->>'path',
    (p_requirement->>'quantity')::integer,
    coalesce(p_requirement->>'condition','Any'),
    p_requirement->>'location',
    nullif(p_requirement->>'budget','null')::numeric,
    coalesce(p_requirement->>'currency','INR'),
    (p_requirement->>'startDate')::date,
    (p_requirement->>'endDate')::date,
    coalesce(p_requirement->>'notes',''),
    p_requirement->>'requesterName',
    p_requirement->>'requesterEmail',
    p_requester_access_token_hash
  ) returning * into v_requirement;

  for v_item in select value from jsonb_array_elements(p_items)
  loop
    insert into public.requirement_items (
      requirement_id, label, category, path, quantity, condition, budget, currency
    ) values (
      v_requirement.id, v_item->>'label', v_item->>'category', v_item->>'path',
      (v_item->>'quantity')::integer, coalesce(v_item->>'condition','Any'),
      nullif(v_item->>'budget','null')::numeric, coalesce(v_item->>'currency', v_requirement.currency)
    )
    returning * into v_inserted;

    v_items := v_items || jsonb_build_array(jsonb_build_object(
      'id', v_inserted.id, 'label', v_inserted.label, 'category', v_inserted.category,
      'path', v_inserted.path, 'quantity', v_inserted.quantity,
      'condition', v_inserted.condition, 'budget', v_inserted.budget,
      'currency', trim(v_inserted.currency)
    ));
  end loop;

  return jsonb_build_object(
    'id', v_requirement.id, 'title', v_requirement.title,
    'category', v_items->0->>'category', 'path', v_items->0->>'path',
    'quantity', (v_items->0->>'quantity')::integer,
    'condition', v_items->0->>'condition',
    'budget', v_items->0->'budget',
    'currency', v_items->0->>'currency',
    'location', v_requirement.location,
    'startDate', v_requirement.start_date, 'endDate', v_requirement.end_date,
    'notes', v_requirement.notes, 'requesterName', '', 'requesterEmail', '',
    'createdAt', v_requirement.created_at, 'items', v_items
  );
end;
$function$;

revoke all on function public.create_requirement_with_items(jsonb, jsonb, text)
  from public, anon, authenticated;
grant execute on function public.create_requirement_with_items(jsonb, jsonb, text)
  to service_role;
