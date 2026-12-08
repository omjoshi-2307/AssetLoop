-- AssetLoop core relational schema.
-- This migration intentionally creates no anon/authenticated policies:
-- all data access must pass through validated server-side API routes.
-- Authentication remains disabled by product decision.

create table public.asset_listings (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null,
  category text not null,
  path text not null,
  quantity integer not null,
  available_quantity integer not null,
  condition text not null,
  location text not null,
  price numeric(12, 2) not null,
  currency character(3) not null default 'INR',
  available_from date not null,
  available_to date not null,
  contact_name text not null,
  contact_email text not null,
  status text not null default 'active',
  created_at timestamptz not null default now(),
  constraint asset_listings_title_check check (char_length(btrim(title)) between 3 and 120),
  constraint asset_listings_description_check check (char_length(btrim(description)) between 1 and 3000),
  constraint asset_listings_category_check check (char_length(btrim(category)) between 1 and 80),
  constraint asset_listings_path_check check (path in ('RENT', 'SELL', 'REUSE')),
  constraint asset_listings_quantity_check check (quantity > 0),
  constraint asset_listings_check check (available_quantity >= 0 and available_quantity <= quantity),
  constraint asset_listings_condition_check check (condition in ('New', 'Good', 'Fair', 'Needs repair')),
  constraint asset_listings_location_check check (char_length(btrim(location)) between 2 and 160),
  constraint asset_listings_price_check check (price >= 0),
  constraint asset_listings_currency_check check (currency ~ '^[A-Z]{3}$'),
  constraint asset_listing_valid_dates check (available_to >= available_from),
  constraint asset_listings_contact_name_check check (char_length(btrim(contact_name)) between 2 and 120),
  constraint asset_listings_contact_email_check check (char_length(contact_email) <= 254),
  constraint asset_listings_status_check check (status in ('active', 'paused', 'closed'))
);

create table public.requirements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null,
  path text not null,
  quantity integer not null,
  condition text not null default 'Any',
  location text not null,
  budget numeric(12, 2),
  currency character(3) not null default 'INR',
  start_date date not null,
  end_date date not null,
  notes text not null default '',
  requester_name text not null,
  requester_email text not null,
  created_at timestamptz not null default now(),
  constraint requirements_title_check check (char_length(btrim(title)) between 3 and 120),
  constraint requirements_category_check check (char_length(btrim(category)) between 1 and 80),
  constraint requirements_path_check check (path in ('RENT', 'SELL', 'REUSE')),
  constraint requirements_quantity_check check (quantity > 0),
  constraint requirements_condition_check check (condition in ('Any', 'New', 'Good', 'Fair', 'Needs repair')),
  constraint requirements_location_check check (char_length(btrim(location)) between 2 and 160),
  constraint requirements_budget_check check (budget is null or budget >= 0),
  constraint requirements_currency_check check (currency ~ '^[A-Z]{3}$'),
  constraint requirement_valid_dates check (end_date >= start_date),
  constraint requirements_notes_check check (char_length(notes) <= 3000),
  constraint requirements_requester_name_check check (char_length(btrim(requester_name)) between 2 and 120),
  constraint requirements_requester_email_check check (char_length(requester_email) <= 254)
);

create table public.asset_requests (
  id uuid primary key default gen_random_uuid(),
  asset_id uuid not null references public.asset_listings(id) on delete restrict,
  requirement_id uuid not null references public.requirements(id) on delete restrict,
  quantity integer not null,
  start_date date not null,
  end_date date not null,
  message text not null default '',
  status text not null default 'pending',
  created_at timestamptz not null default now(),
  constraint asset_requests_quantity_check check (quantity > 0),
  constraint asset_request_valid_dates check (end_date >= start_date),
  constraint asset_requests_message_check check (char_length(message) <= 3000),
  constraint asset_requests_status_check check (status in ('pending', 'approved', 'declined', 'cancelled')),
  constraint one_active_request_per_requirement_listing unique (asset_id, requirement_id)
);

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null unique references public.asset_requests(id) on delete restrict,
  asset_id uuid not null references public.asset_listings(id) on delete restrict,
  requirement_id uuid not null references public.requirements(id) on delete restrict,
  quantity integer not null,
  start_date date not null,
  end_date date not null,
  status text not null default 'upcoming',
  created_at timestamptz not null default now(),
  constraint bookings_quantity_check check (quantity > 0),
  constraint booking_valid_dates check (end_date >= start_date),
  constraint bookings_status_check check (status in ('upcoming', 'active', 'completed', 'cancelled'))
);

create index asset_listings_marketplace_idx
  on public.asset_listings (status, path, category, location);
create index requirements_created_at_idx
  on public.requirements (created_at desc);
create index asset_requests_asset_status_idx
  on public.asset_requests (asset_id, status);
create index bookings_asset_dates_idx
  on public.bookings (asset_id, start_date, end_date)
  where status in ('upcoming', 'active');

alter table public.asset_listings enable row level security;
alter table public.requirements enable row level security;
alter table public.asset_requests enable row level security;
alter table public.bookings enable row level security;

grant all privileges on table public.asset_listings to service_role;
grant all privileges on table public.requirements to service_role;
grant all privileges on table public.asset_requests to service_role;
grant all privileges on table public.bookings to service_role;
