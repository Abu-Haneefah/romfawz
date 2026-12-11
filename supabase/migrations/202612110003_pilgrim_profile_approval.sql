-- Track completion review separately; submitted pilgrims retain dashboard access while review is pending.
alter table public.pilgrim_profiles drop constraint if exists pilgrim_profiles_status_check;
-- Convert the old state while its constraint is removed, before installing the new allowed states.
update public.pilgrim_profiles
set status = case when completion_percent = 100 then 'pending_approval' else 'draft' end
where status = 'complete';
alter table public.pilgrim_profiles add constraint pilgrim_profiles_status_check
  check (status in ('draft','pending_approval','approved','changes_requested'));
alter table public.pilgrim_profiles
  add column if not exists reviewed_at timestamptz,
  add column if not exists reviewed_by uuid references public.profiles(id) on delete set null,
  add column if not exists review_note text;


create table if not exists public.pilgrim_profile_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  author_role text not null check (author_role in ('pilgrim','admin')),
  body text not null check (char_length(body) between 1 and 3000),
  created_at timestamptz not null default now()
);
create index if not exists pilgrim_profile_messages_user_created_idx on public.pilgrim_profile_messages(user_id, created_at);
alter table public.pilgrim_profile_messages enable row level security;
drop policy if exists "profile messages owner and admin read" on public.pilgrim_profile_messages;
create policy "profile messages owner and admin read" on public.pilgrim_profile_messages for select to authenticated using (user_id = auth.uid() or public.is_super_admin());
drop policy if exists "profile messages owner and admin insert" on public.pilgrim_profile_messages;
create policy "profile messages owner and admin insert" on public.pilgrim_profile_messages for insert to authenticated with check (
  (user_id = auth.uid() and author_id = auth.uid() and author_role = 'pilgrim')
  or (public.is_super_admin() and author_id = auth.uid() and author_role = 'admin')
);
grant select, insert on public.pilgrim_profile_messages to authenticated;
revoke update, delete on public.pilgrim_profile_messages from authenticated;

create or replace function public.guard_pilgrim_profile_completion()
returns trigger language plpgsql security definer set search_path = public
as $$
declare
  required_documents text[] := array['pilgrim_photo','passport_bio_page','vaccination_certificate','pilgrim_signature','referee1_signature','referee2_signature'];
  document_name text;
  object_path text;
begin
  if auth.uid() is not null and not public.is_super_admin() then
    if new.user_id <> auth.uid() then raise exception 'Pilgrim profiles can only be saved by their owner'; end if;
    new.completion_percent := public.calculate_pilgrim_profile_completion(new.form_data, new.document_paths);
    if lower(coalesce(new.form_data->>'chronic_condition','')) = 'yes' then
      required_documents := required_documents || array['doctor_travel_permit'];
    end if;
    foreach document_name in array required_documents loop
      object_path := new.document_paths->>document_name;
      if object_path is null or object_path not like auth.uid()::text || '/%' or not exists (
        select 1 from storage.objects where bucket_id = 'documents' and name = object_path
      ) then
        new.completion_percent := least(new.completion_percent, 99);
      end if;
    end loop;
    new.status := case when new.completion_percent = 100 then 'pending_approval' else 'draft' end;
    new.completed_at := case when new.completion_percent = 100 then coalesce(new.completed_at, now()) else null end;
    new.reviewed_at := null;
    new.reviewed_by := null;
  end if;
  return new;
end;
$$;

