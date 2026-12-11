-- Persist resumable Hajj and Umrah application profile data separately from the basic account profile.
create table if not exists public.pilgrim_profiles (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  form_data jsonb not null default '{}'::jsonb,
  document_paths jsonb not null default '{}'::jsonb,
  completion_percent integer not null default 0 check (completion_percent between 0 and 100),
  status text not null default 'draft' check (status in ('draft', 'complete')),
  updated_at timestamptz not null default now(),
  completed_at timestamptz
);

alter table public.pilgrim_profiles enable row level security;
drop policy if exists "pilgrim profile owner and admin read" on public.pilgrim_profiles;
create policy "pilgrim profile owner and admin read" on public.pilgrim_profiles for select to authenticated using (user_id = auth.uid() or public.is_super_admin());
drop policy if exists "pilgrim profile owner and admin insert" on public.pilgrim_profiles;
create policy "pilgrim profile owner and admin insert" on public.pilgrim_profiles for insert to authenticated with check (user_id = auth.uid() or public.is_super_admin());
drop policy if exists "pilgrim profile owner and admin update" on public.pilgrim_profiles;
create policy "pilgrim profile owner and admin update" on public.pilgrim_profiles for update to authenticated using (user_id = auth.uid() or public.is_super_admin()) with check (user_id = auth.uid() or public.is_super_admin());

-- Completion is derived in the database so a browser cannot mark an unfinished profile complete.
create or replace function public.calculate_pilgrim_profile_completion(p_data jsonb, p_documents jsonb)
returns integer language plpgsql immutable set search_path = public
as $$
declare
  required_fields text[] := array[
    'full_name','residential_address','phone','contact_email','nationality','marital_status','gender',
    'date_of_birth','place_of_birth','passport_number','passport_place_of_issue','passport_issue_date','passport_expiry_date',
    'next_of_kin_name','next_of_kin_address','next_of_kin_phone','next_of_kin_email','chronic_condition',
    'referee1_name','referee1_address','referee1_phone','referee2_name','referee2_address','referee2_phone','imam_reference'
  ];
  required_documents text[] := array['pilgrim_photo','passport_bio_page','vaccination_certificate','pilgrim_signature','referee1_signature','referee2_signature'];
  total_count integer;
  completed_count integer;
  document_count integer;
begin
  if lower(coalesce(p_data->>'gender','')) = 'female' then
    required_fields := required_fields || array['accompanying_male_name','accompanying_male_relationship','accompanying_male_phone','accompanying_male_email','accompanying_male_passport_number','accompanying_male_passport_place','accompanying_male_passport_issue_date','accompanying_male_passport_expiry_date'];
  end if;
  if lower(coalesce(p_data->>'chronic_condition','')) = 'yes' then
    required_fields := required_fields || array['condition_details','condition_duration','regular_medication'];
    required_documents := required_documents || array['doctor_travel_permit'];
  end if;
  total_count := cardinality(required_fields) + cardinality(required_documents);
  select count(*) into completed_count
  from unnest(required_fields) as f(field_name)
  where case when f.field_name = 'imam_reference'
    then coalesce(p_data->>'referee1_is_imam','false') = 'true' or coalesce(p_data->>'referee2_is_imam','false') = 'true'
    else length(btrim(coalesce(p_data->>f.field_name,''))) > 0 end;
  select count(*) into document_count
  from unnest(required_documents) as d(document_name)
  where length(btrim(coalesce(p_documents->>d.document_name,''))) > 0;
  return round((completed_count + document_count) * 100.0 / greatest(total_count, 1))::integer;
end;
$$;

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
    new.status := case when new.completion_percent = 100 then 'complete' else 'draft' end;
    new.completed_at := case when new.status = 'complete' then coalesce(new.completed_at, now()) else null end;
  end if;
  return new;
end;
$$;
drop trigger if exists guard_pilgrim_profile_completion on public.pilgrim_profiles;
create trigger guard_pilgrim_profile_completion before insert or update on public.pilgrim_profiles for each row execute procedure public.guard_pilgrim_profile_completion();

create or replace function public.next_pilgrim_payment_reference()
returns text language plpgsql security definer set search_path = public
as $$
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  return 'RMF-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.payment_reference_seq')::text, 5, '0');
end;
$$;
revoke all on function public.next_pilgrim_payment_reference() from public, anon;
grant execute on function public.next_pilgrim_payment_reference() to authenticated;

drop policy if exists "notifications owner insert own" on public.notifications;
create policy "notifications owner insert own" on public.notifications for insert to authenticated with check (user_id = auth.uid());

-- Keep uploaded passport and health files private; the existing documents bucket and user-folder read/insert policies apply.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('documents', 'documents', false, 5242880, array['image/png','image/jpeg','image/webp','application/pdf'])
on conflict (id) do update set public = false, file_size_limit = 5242880, allowed_mime_types = excluded.allowed_mime_types;
