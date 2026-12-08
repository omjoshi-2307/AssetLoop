-- Atomic per-source API rate limits for Vercel serverless functions.
-- Only a SHA-256 hash of the source address and endpoint scope is persisted.

create table public.api_rate_limit_buckets (
  key_hash text primary key,
  window_started_at timestamptz not null,
  request_count integer not null,
  constraint api_rate_limit_buckets_key_hash_check
    check (key_hash ~ '^[a-f0-9]{64}$'),
  constraint api_rate_limit_buckets_request_count_check
    check (request_count > 0)
);

create index api_rate_limit_buckets_window_started_at_idx
  on public.api_rate_limit_buckets (window_started_at);

alter table public.api_rate_limit_buckets enable row level security;

revoke all on table public.api_rate_limit_buckets from public, anon, authenticated;
grant all privileges on table public.api_rate_limit_buckets to service_role;

create or replace function public.consume_api_rate_limit(
  p_key_hash text,
  p_limit integer,
  p_window_seconds integer
)
returns table (
  allowed boolean,
  remaining integer,
  reset_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_now timestamptz := clock_timestamp();
  v_window_started_at timestamptz;
  v_request_count integer;
begin
  if p_key_hash is null or p_key_hash !~ '^[a-f0-9]{64}$'
     or p_limit is null or p_limit < 1 or p_limit > 1000
     or p_window_seconds is null or p_window_seconds < 1 or p_window_seconds > 3600 then
    raise exception using errcode = '22023', message = 'Invalid API rate-limit parameters.';
  end if;

  insert into public.api_rate_limit_buckets as current_bucket (
    key_hash, window_started_at, request_count
  ) values (
    p_key_hash, v_now, 1
  )
  on conflict (key_hash) do update
  set
    window_started_at = case
      when current_bucket.window_started_at <= v_now - make_interval(secs => p_window_seconds)
        then v_now
      else current_bucket.window_started_at
    end,
    request_count = case
      when current_bucket.window_started_at <= v_now - make_interval(secs => p_window_seconds)
        then 1
      else current_bucket.request_count + 1
    end
  returning current_bucket.window_started_at, current_bucket.request_count
  into v_window_started_at, v_request_count;

  return query
  select
    v_request_count <= p_limit,
    greatest(p_limit - v_request_count, 0),
    v_window_started_at + make_interval(secs => p_window_seconds);
end;
$function$;

revoke all on function public.consume_api_rate_limit(text, integer, integer)
  from public, anon, authenticated;
grant execute on function public.consume_api_rate_limit(text, integer, integer)
  to service_role;
