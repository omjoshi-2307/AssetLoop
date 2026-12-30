-- Capability-scoped notifications for request and booking lifecycle events.

create table public.notification_events (
  id uuid primary key default gen_random_uuid(),
  recipient_type text not null,
  asset_id uuid references public.asset_listings(id) on delete restrict,
  requirement_id uuid references public.requirements(id) on delete restrict,
  request_id uuid references public.asset_requests(id) on delete restrict,
  booking_id uuid references public.bookings(id) on delete restrict,
  event_type text not null,
  title text not null,
  message text not null,
  created_at timestamptz not null default now(),
  read_at timestamptz,
  constraint notification_events_recipient_check
    check (
      (recipient_type = 'owner' and asset_id is not null)
      or (recipient_type = 'requester' and requirement_id is not null)
    ),
  constraint notification_events_type_check
    check (event_type in (
      'request_received', 'request_submitted', 'request_approved', 'request_declined',
      'booking_created', 'booking_status_changed'
    )),
  constraint notification_events_title_check check (char_length(title) between 1 and 120),
  constraint notification_events_message_check check (char_length(message) between 1 and 500)
);

create index notification_events_owner_created_idx
  on public.notification_events (asset_id, created_at desc)
  where recipient_type = 'owner';

create index notification_events_requester_created_idx
  on public.notification_events (requirement_id, created_at desc)
  where recipient_type = 'requester';

alter table public.notification_events enable row level security;
revoke all on public.notification_events from public, anon, authenticated;
grant all privileges on public.notification_events to service_role;

create or replace function public.emit_asset_request_notifications()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  v_asset_title text;
  v_requirement_title text;
begin
  select title into v_asset_title from public.asset_listings where id = new.asset_id;
  select title into v_requirement_title from public.requirements where id = new.requirement_id;

  if tg_op = 'INSERT' then
    insert into public.notification_events (
      recipient_type, asset_id, requirement_id, request_id, event_type, title, message
    ) values
    (
      'owner', new.asset_id, new.requirement_id, new.id, 'request_received',
      'New request received',
      format('%s requested %s unit(s) from %s.', coalesce(v_requirement_title, 'A requirement'), new.quantity, coalesce(v_asset_title, 'your listing'))
    ),
    (
      'requester', null, new.requirement_id, new.id, 'request_submitted',
      'Request submitted',
      format('Your request for %s unit(s) of %s has been submitted.', new.quantity, coalesce(v_asset_title, 'the selected listing'))
    );
  elsif tg_op = 'UPDATE' and old.status is distinct from new.status then
    if new.status = 'approved' then
      insert into public.notification_events (
        recipient_type, asset_id, requirement_id, request_id, event_type, title, message
      ) values (
        'requester', null, new.requirement_id, new.id, 'request_approved',
        'Request approved',
        format('Your request for %s unit(s) of %s was approved.', new.quantity, coalesce(v_asset_title, 'the selected listing'))
      );
    elsif new.status = 'declined' then
      insert into public.notification_events (
        recipient_type, asset_id, requirement_id, request_id, event_type, title, message
      ) values (
        'requester', null, new.requirement_id, new.id, 'request_declined',
        'Request declined',
        format('Your request for %s unit(s) of %s was declined.', new.quantity, coalesce(v_asset_title, 'the selected listing'))
      );
    end if;
  end if;

  return new;
end;
$function$;

create or replace function public.emit_booking_notifications()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  v_asset_title text;
begin
  select title into v_asset_title from public.asset_listings where id = new.asset_id;

  if tg_op = 'INSERT' then
    insert into public.notification_events (
      recipient_type, asset_id, requirement_id, request_id, booking_id, event_type, title, message
    ) values
    (
      'owner', new.asset_id, new.requirement_id, new.request_id, new.id, 'booking_created',
      'Rental booking created',
      format('%s unit(s) of %s are booked for %s to %s.', new.quantity, coalesce(v_asset_title, 'your listing'), new.start_date, new.end_date)
    ),
    (
      'requester', null, new.requirement_id, new.request_id, new.id, 'booking_created',
      'Rental booking created',
      format('Your booking for %s unit(s) of %s is confirmed for %s to %s.', new.quantity, coalesce(v_asset_title, 'the listing'), new.start_date, new.end_date)
    );
  elsif tg_op = 'UPDATE' and old.status is distinct from new.status then
    insert into public.notification_events (
      recipient_type, asset_id, requirement_id, request_id, booking_id, event_type, title, message
    ) values
    (
      'owner', new.asset_id, new.requirement_id, new.request_id, new.id, 'booking_status_changed',
      'Booking status changed',
      format('Booking for %s changed to %s.', coalesce(v_asset_title, 'your listing'), new.status)
    ),
    (
      'requester', null, new.requirement_id, new.request_id, new.id, 'booking_status_changed',
      'Booking status changed',
      format('Your booking for %s changed to %s.', coalesce(v_asset_title, 'the listing'), new.status)
    );
  end if;

  return new;
end;
$function$;

drop trigger if exists asset_requests_notification_events on public.asset_requests;
create trigger asset_requests_notification_events
after insert or update of status on public.asset_requests
for each row execute function public.emit_asset_request_notifications();

drop trigger if exists bookings_notification_events on public.bookings;
create trigger bookings_notification_events
after insert or update of status on public.bookings
for each row execute function public.emit_booking_notifications();

revoke all on function public.emit_asset_request_notifications() from public, anon, authenticated;
revoke all on function public.emit_booking_notifications() from public, anon, authenticated;
grant execute on function public.emit_asset_request_notifications() to service_role;
grant execute on function public.emit_booking_notifications() to service_role;
