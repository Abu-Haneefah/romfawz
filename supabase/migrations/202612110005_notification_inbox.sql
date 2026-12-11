-- Persist admin inbox entries for pilgrim events. The existing notifications
-- table is already the inbox for pilgrims and supports per-user read_at state.
create index if not exists notifications_user_created_idx
  on public.notifications(user_id, created_at desc);

create or replace function public.notify_super_admins_for_application()
returns trigger language plpgsql security definer set search_path = public
as $$
declare
  pilgrim_name text;
  program_name text;
begin
  select coalesce(nullif(full_name, ''), email, 'A pilgrim') into pilgrim_name
  from public.profiles where id = new.user_id;
  select title into program_name from public.packages where id = new.package_id;
  insert into public.notifications (user_id, title, body, entity, entity_id)
  select id, 'New program application',
    format('%s registered for %s.', coalesce(pilgrim_name, 'A pilgrim'), coalesce(program_name, 'a travel program')),
    'application', new.id
  from public.profiles where role = 'super_admin';
  return new;
end;
$$;
drop trigger if exists notify_admins_on_application on public.applications;
create trigger notify_admins_on_application
after insert on public.applications
for each row execute function public.notify_super_admins_for_application();

create or replace function public.notify_super_admins_for_payment()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  insert into public.notifications (user_id, title, body, entity, entity_id)
  select id, 'New payment submitted',
    format('%s submitted a transfer of %s %s for review. Reference: %s.',
      coalesce(nullif(new.payer_name, ''), 'A pilgrim'), new.currency,
      to_char(new.amount_declared, 'FM999,999,999,990.00'), new.reference),
    'payment', new.id
  from public.profiles where role = 'super_admin';
  return new;
end;
$$;
drop trigger if exists notify_admins_on_payment on public.payments;
create trigger notify_admins_on_payment
after insert on public.payments
for each row execute function public.notify_super_admins_for_payment();

create or replace function public.notify_super_admins_for_profile()
returns trigger language plpgsql security definer set search_path = public
as $$
declare
  pilgrim_name text;
begin
  if new.status <> 'pending_approval' then return new; end if;
  if tg_op = 'UPDATE' and old.status = new.status then return new; end if;
  select coalesce(nullif(full_name, ''), email, 'A pilgrim') into pilgrim_name
  from public.profiles where id = new.user_id;
  insert into public.notifications (user_id, title, body, entity, entity_id)
  select id, 'Pilgrim profile submitted',
    format('%s submitted a complete Hajj and Umrah profile for review.', coalesce(pilgrim_name, 'A pilgrim')),
    'pilgrim_profile', new.user_id
  from public.profiles where role = 'super_admin';
  return new;
end;
$$;
drop trigger if exists notify_admins_on_pilgrim_profile on public.pilgrim_profiles;
create trigger notify_admins_on_pilgrim_profile
after insert or update of status on public.pilgrim_profiles
for each row execute function public.notify_super_admins_for_profile();

create or replace function public.notify_super_admins_for_profile_message()
returns trigger language plpgsql security definer set search_path = public
as $$
declare
  pilgrim_name text;
begin
  if new.author_role <> 'pilgrim' then return new; end if;
  select coalesce(nullif(full_name, ''), email, 'A pilgrim') into pilgrim_name
  from public.profiles where id = new.user_id;
  insert into public.notifications (user_id, title, body, entity, entity_id)
  select id, 'Pilgrim replied to a profile review',
    format('%s replied: %s', coalesce(pilgrim_name, 'A pilgrim'), left(new.body, 400)),
    'pilgrim_profile', new.user_id
  from public.profiles where role = 'super_admin';
  return new;
end;
$$;
drop trigger if exists notify_admins_on_profile_message on public.pilgrim_profile_messages;
create trigger notify_admins_on_profile_message
after insert on public.pilgrim_profile_messages
for each row execute function public.notify_super_admins_for_profile_message();
