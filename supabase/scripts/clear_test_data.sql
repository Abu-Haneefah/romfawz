-- Destructive test-data reset.
-- Run manually in the Supabase SQL Editor only after selecting the intended project.
-- Removes pilgrim accounts and operational/test records. Preserves the super-admin,
-- travel programs, and bank-account configuration so the application remains usable.
-- Supabase Storage files in the `documents` and `payment-proofs` buckets are not
-- deleted by this SQL; remove those through Storage after running this script.

begin;

do $$
begin
  if not exists (select 1 from public.profiles where role = 'super_admin') then
    raise exception 'Reset stopped: no super-admin profile exists to preserve.';
  end if;
end;
$$;

delete from public.pilgrim_profile_messages;
delete from public.notifications;
delete from public.activity_logs;
delete from public.announcements;
delete from public.leads;
delete from public.documents;
delete from public.payments;
delete from public.applications;
delete from public.pilgrim_profiles;

-- Delete test/customer Google-auth accounts. The related public.profiles rows
-- and any remaining user-owned rows cascade from auth.users.
delete from auth.users
where id in (select id from public.profiles where role = 'customer');

-- Start payment references from the beginning after payment rows are cleared.
alter sequence public.payment_reference_seq restart with 1;
alter sequence public.payment_receipt_seq restart with 1;

commit;
