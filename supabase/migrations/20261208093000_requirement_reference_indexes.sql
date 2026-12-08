create index if not exists asset_requests_requirement_idx
  on public.asset_requests (requirement_id);

create index if not exists bookings_requirement_idx
  on public.bookings (requirement_id);