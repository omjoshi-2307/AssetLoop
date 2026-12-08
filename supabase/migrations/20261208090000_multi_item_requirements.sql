-- Multi-item requirements with item-scoped requests.
-- The parent requirement keeps shared location, dates and requester details.
-- Each child item has its own category, path, quantity, condition and budget.

create table if not exists public.requirement_items (
  id uuid primary key default gen_random_uuid(),
  requirement_id uuid not null references public.requirements(id) on delete cascade,
  label text not null,
  category text not null,
  path text not null,
  quantity integer not null,
  condition text not null default 'Any',
  budget numeric(12,2),
  currency character(3) not null default 'INR',
  created_at timestamptz not null default now(),
  constraint requirement_items_label_check check (char_length(btrim(label)) between 2 and 120),
  constraint requirement_items_category_check check (char_length(btrim(category)) between 1 and 80),
  constraint requirement_items_path_check check (path in ('RENT','SELL','REUSE')),
  constraint requirement_items_quantity_check check (quantity > 0),
  constraint requirement_items_condition_check check (condition in ('Any','New','Good','Fair','Needs repair')),
  constraint requirement_items_budget_check check (budget is null or budget >= 0),
  constraint requirement_items_currency_check check (currency ~ '^[A-Z]{3}$')
);

create index if not exists requirement_items_requirement_idx
  on public.requirement_items (requirement_id, created_at);

alter table public.requirement_items enable row level security;
grant all privileges on table public.requirement_items to service_role;

alter table public.asset_requests
  add column if not exists requirement_item_id uuid references public.requirement_items(id) on delete restrict;

alter table public.asset_requests
  drop constraint if exists one_active_request_per_requirement_listing;

create unique index if not exists one_request_per_requirement_item_listing
  on public.asset_requests (asset_id, requirement_item_id)
  where requirement_item_id is not null;

create unique index if not exists one_request_per_legacy_requirement_listing
  on public.asset_requests (asset_id, requirement_id)
  where requirement_item_id is null;

create index if not exists asset_requests_requirement_item_idx
  on public.asset_requests (requirement_item_id)
  where requirement_item_id is not null;

create or replace function public.create_requirement_with_items(
  p_requirement jsonb,
  p_items jsonb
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

  insert into public.requirements (
    title, category, path, quantity, condition, location, budget, currency,
    start_date, end_date, notes, requester_name, requester_email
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
    p_requirement->>'requesterEmail'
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

revoke all on function public.create_requirement_with_items(jsonb, jsonb)
  from public, anon, authenticated;
grant execute on function public.create_requirement_with_items(jsonb, jsonb)
  to service_role;
