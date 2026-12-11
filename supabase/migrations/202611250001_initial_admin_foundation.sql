-- Romfawz admin foundation: profiles, programs, applications and manual payments.
create extension if not exists pgcrypto;

do $$ begin
  create type public.application_status as enum ('submitted','documents_pending','under_review','visa_processing','approved','ready_to_travel','completed','rejected');
exception when duplicate_object then null; end $$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  email text,
  phone text,
  country text,
  passport_number text,
  date_of_birth date,
  avatar_url text,
  role text not null default 'customer' check (role in ('customer','super_admin')),
  created_at timestamptz not null default now()
);

create table if not exists public.packages (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('hajj','umrah')),
  title text not null,
  description text not null default '',
  price numeric(12,2) not null default 0 check (price >= 0),
  currency text not null default 'NGN',
  start_date date,
  end_date date,
  duration_days integer check (duration_days is null or duration_days > 0),
  capacity integer check (capacity is null or capacity >= 0),
  inclusions jsonb not null default '[]'::jsonb,
  image_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  package_id uuid references public.packages(id) on delete set null,
  status public.application_status not null default 'submitted',
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null,
  file_path text not null,
  status text not null default 'pending' check (status in ('pending','verified','rejected')),
  created_at timestamptz not null default now()
);

create table if not exists public.bank_accounts (
  id uuid primary key default gen_random_uuid(),
  bank_name text not null,
  account_name text not null,
  account_number text not null,
  is_active boolean not null default true,
  is_primary boolean not null default false,
  instructions text,
  created_at timestamptz not null default now()
);

insert into public.bank_accounts (bank_name, account_name, account_number, is_active, is_primary, instructions)
select 'FCMB', 'Romfawz Global Limited', '2002951583', true, true, 'Use the Romfawz payment reference as your transfer narration.'
where not exists (select 1 from public.bank_accounts);

create sequence if not exists public.payment_reference_seq;
create sequence if not exists public.payment_receipt_seq;

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  receipt_number text unique,
  reference text unique not null,
  application_id uuid not null references public.applications(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  amount_declared numeric(12,2) not null check (amount_declared > 0),
  amount_confirmed numeric(12,2) check (amount_confirmed is null or amount_confirmed > 0),
  currency text not null default 'NGN',
  payer_name text not null,
  payer_phone text not null,
  payer_email text,
  sender_bank text,
  transfer_date timestamptz not null,
  bank_account_id uuid references public.bank_accounts(id) on delete set null,
  message text,
  proof_path text,
  proof_hash text,
  status text not null default 'pending_confirmation' check (status in ('pending_confirmation','confirmed','rejected','needs_info')),
  admin_note text,
  rejection_reason text,
  confirmed_by uuid references public.profiles(id),
  confirmed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  phone text not null,
  service text,
  preferred_period text,
  message text,
  created_at timestamptz not null default now()
);

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  entity text not null,
  entity_id uuid,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  body text not null,
  entity text,
  entity_id uuid,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create or replace function public.is_super_admin()
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.profiles where id = auth.uid() and role = 'super_admin') $$;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email) values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''), new.email)
    on conflict (id) do update set email = excluded.email;
  return new;
end;
$$;
drop trigger if exists on_auth_user_updated on auth.users;
create trigger on_auth_user_updated after update of email on auth.users for each row execute procedure public.handle_new_user();
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute procedure public.handle_new_user();

create or replace function public.protect_profile_role()
returns trigger language plpgsql security definer set search_path = public
as $$
declare
  allow_first_admin boolean := false;
begin
  if old.role is distinct from new.role then
    allow_first_admin := coalesce(auth.uid() is null
      and current_setting('romfawz.allow_first_admin', true) = 'on'
      and not exists (select 1 from public.profiles where role = 'super_admin'), false);
  end if;
  if old.role is distinct from new.role and not public.is_super_admin() and not allow_first_admin then
    raise exception 'Only a super admin can change profile roles';
  end if;
  return new;
end;
$$;
drop trigger if exists protect_profile_role on public.profiles;
create trigger protect_profile_role before update on public.profiles for each row execute procedure public.protect_profile_role();

create or replace function public.prepare_payment()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    if new.reference is null or new.reference = '' then
      new.reference := 'RMF-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.payment_reference_seq')::text, 5, '0');
    end if;
    if not public.is_super_admin() then
      new.status := 'pending_confirmation';
      new.amount_confirmed := null;
      new.confirmed_by := null;
      new.confirmed_at := null;
      new.receipt_number := null;
    end if;
  else
    if not public.is_super_admin() and (
      new.status is distinct from old.status or new.amount_confirmed is distinct from old.amount_confirmed or
      new.confirmed_by is distinct from old.confirmed_by or new.confirmed_at is distinct from old.confirmed_at or
      new.receipt_number is distinct from old.receipt_number
    ) then raise exception 'Only a super admin can change payment confirmation fields'; end if;
    if old.status = 'confirmed' and new.status is distinct from old.status then
      raise exception 'Confirmed payments must be reversed through a separately audited action';
    end if;
    if old.status = 'confirmed' and (
      new.amount_confirmed is distinct from old.amount_confirmed or new.confirmed_by is distinct from old.confirmed_by or
      new.confirmed_at is distinct from old.confirmed_at or new.receipt_number is distinct from old.receipt_number
    ) then raise exception 'Confirmed payment details cannot be edited without a reversal'; end if;
  end if;
  if new.status = 'confirmed' and new.receipt_number is null then
    new.receipt_number := 'RCP-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.payment_receipt_seq')::text, 5, '0');
    new.confirmed_at := coalesce(new.confirmed_at, now());
    new.amount_confirmed := coalesce(new.amount_confirmed, new.amount_declared);
    new.updated_at := now();
  end if;
  return new;
end;
$$;
drop trigger if exists prepare_payment on public.payments;
create trigger prepare_payment before insert or update on public.payments for each row execute procedure public.prepare_payment();

create or replace function public.log_payment_change()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  insert into public.activity_logs (actor_id, action, entity, entity_id, details)
  values (auth.uid(), case when tg_op = 'INSERT' then 'payment_recorded' else 'payment_' || new.status end,
    'payment', new.id, jsonb_build_object('reference', new.reference, 'old_status', case when tg_op = 'UPDATE' then old.status else null end, 'new_status', new.status));
  return new;
end;
$$;
drop trigger if exists log_payment_change on public.payments;
create trigger log_payment_change after insert or update of status on public.payments for each row execute procedure public.log_payment_change();

create or replace view public.application_balances with (security_invoker = true) as
select a.id as application_id, coalesce(pkg.price, 0)::numeric(12,2) as total_price,
  coalesce(sum(p.amount_confirmed) filter (where p.status = 'confirmed'), 0)::numeric(12,2) as total_confirmed,
  coalesce(sum(p.amount_declared) filter (where p.status in ('pending_confirmation','needs_info')), 0)::numeric(12,2) as total_pending,
  greatest(coalesce(pkg.price, 0) - coalesce(sum(p.amount_confirmed) filter (where p.status = 'confirmed'), 0), 0)::numeric(12,2) as balance_remaining,
  case when coalesce(sum(p.amount_confirmed) filter (where p.status = 'confirmed'), 0) = 0 then 'unpaid'
    when coalesce(sum(p.amount_confirmed) filter (where p.status = 'confirmed'), 0) < coalesce(pkg.price, 0) then 'partial'
    when coalesce(sum(p.amount_confirmed) filter (where p.status = 'confirmed'), 0) = coalesce(pkg.price, 0) then 'paid' else 'overpaid' end as payment_status
from public.applications a left join public.packages pkg on pkg.id = a.package_id
left join public.payments p on p.application_id = a.id group by a.id, pkg.price;

alter table public.profiles enable row level security;
alter table public.packages enable row level security;
alter table public.applications enable row level security;
alter table public.documents enable row level security;
alter table public.bank_accounts enable row level security;
alter table public.payments enable row level security;
alter table public.leads enable row level security;
alter table public.announcements enable row level security;
alter table public.activity_logs enable row level security;
alter table public.notifications enable row level security;

drop policy if exists "profiles select own or admin" on public.profiles;
create policy "profiles select own or admin" on public.profiles for select to authenticated using (id = auth.uid() or public.is_super_admin());
drop policy if exists "profiles update own or admin" on public.profiles;
create policy "profiles update own or admin" on public.profiles for update to authenticated using (id = auth.uid() or public.is_super_admin()) with check (id = auth.uid() or public.is_super_admin());
drop policy if exists "packages public active read" on public.packages;
create policy "packages public active read" on public.packages for select to anon, authenticated using (is_active or public.is_super_admin());
drop policy if exists "packages admin manage" on public.packages;
create policy "packages admin manage" on public.packages for all to authenticated using (public.is_super_admin()) with check (public.is_super_admin());
drop policy if exists "applications owner or admin" on public.applications;
create policy "applications owner or admin" on public.applications for all to authenticated using (user_id = auth.uid() or public.is_super_admin()) with check (user_id = auth.uid() or public.is_super_admin());
drop policy if exists "documents owner or admin" on public.documents;
create policy "documents owner or admin" on public.documents for all to authenticated using (user_id = auth.uid() or public.is_super_admin()) with check (user_id = auth.uid() or public.is_super_admin());
drop policy if exists "bank accounts active read" on public.bank_accounts;
create policy "bank accounts active read" on public.bank_accounts for select to authenticated using (is_active or public.is_super_admin());
drop policy if exists "bank accounts admin manage" on public.bank_accounts;
create policy "bank accounts admin manage" on public.bank_accounts for all to authenticated using (public.is_super_admin()) with check (public.is_super_admin());
drop policy if exists "payments owner/admin select" on public.payments;
create policy "payments owner/admin select" on public.payments for select to authenticated using (user_id = auth.uid() or public.is_super_admin());
drop policy if exists "payments owner pending insert" on public.payments;
create policy "payments owner pending insert" on public.payments for insert to authenticated with check (user_id = auth.uid() and exists (select 1 from public.applications a where a.id = application_id and a.user_id = auth.uid()));
drop policy if exists "payments owner editable or admin" on public.payments;
create policy "payments owner editable or admin" on public.payments for update to authenticated using ((user_id = auth.uid() and status in ('pending_confirmation','needs_info')) or public.is_super_admin()) with check ((user_id = auth.uid() and status in ('pending_confirmation','needs_info')) or public.is_super_admin());
drop policy if exists "payments admin delete" on public.payments;
create policy "payments admin delete" on public.payments for delete to authenticated using (public.is_super_admin());
drop policy if exists "leads anyone insert" on public.leads;
create policy "leads anyone insert" on public.leads for insert to anon, authenticated with check (true);
drop policy if exists "leads admin read" on public.leads;
create policy "leads admin read" on public.leads for select to authenticated using (public.is_super_admin());
drop policy if exists "leads admin update" on public.leads;
create policy "leads admin update" on public.leads for update to authenticated using (public.is_super_admin()) with check (public.is_super_admin());
drop policy if exists "announcements public read" on public.announcements;
create policy "announcements public read" on public.announcements for select to anon, authenticated using (true);
drop policy if exists "announcements admin manage" on public.announcements;
create policy "announcements admin manage" on public.announcements for all to authenticated using (public.is_super_admin()) with check (public.is_super_admin());
drop policy if exists "activity logs admin read" on public.activity_logs;
create policy "activity logs admin read" on public.activity_logs for select to authenticated using (public.is_super_admin());
drop policy if exists "activity logs admin insert" on public.activity_logs;
create policy "activity logs admin insert" on public.activity_logs for insert to authenticated with check (public.is_super_admin());
drop policy if exists "notifications owner/admin read" on public.notifications;
create policy "notifications owner/admin read" on public.notifications for select to authenticated using (user_id = auth.uid() or public.is_super_admin());
drop policy if exists "notifications admin insert" on public.notifications;
create policy "notifications admin insert" on public.notifications for insert to authenticated with check (public.is_super_admin());
drop policy if exists "notifications owner update read" on public.notifications;
create policy "notifications owner update read" on public.notifications for update to authenticated using (user_id = auth.uid() or public.is_super_admin()) with check (user_id = auth.uid() or public.is_super_admin());
revoke update on public.notifications from authenticated;
grant update (read_at) on public.notifications to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('payment-proofs', 'payment-proofs', false, 5242880, array['image/png','image/jpeg','image/webp','application/pdf'])
on conflict (id) do update set public = false, file_size_limit = 5242880, allowed_mime_types = excluded.allowed_mime_types;
insert into storage.buckets (id, name, public)
values ('documents', 'documents', false)
on conflict (id) do update set public = false;
drop policy if exists "payment proof owner/admin read" on storage.objects;
create policy "payment proof owner/admin read" on storage.objects for select to authenticated using (bucket_id = 'payment-proofs' and (name like auth.uid()::text || '/%' or public.is_super_admin()));
drop policy if exists "payment proof owner insert" on storage.objects;
create policy "payment proof owner insert" on storage.objects for insert to authenticated with check (bucket_id = 'payment-proofs' and name like auth.uid()::text || '/%');
drop policy if exists "documents owner/admin read" on storage.objects;
create policy "documents owner/admin read" on storage.objects for select to authenticated using (bucket_id = 'documents' and (name like auth.uid()::text || '/%' or public.is_super_admin()));
drop policy if exists "documents owner insert" on storage.objects;
create policy "documents owner insert" on storage.objects for insert to authenticated with check (bucket_id = 'documents' and name like auth.uid()::text || '/%');

