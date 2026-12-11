-- Permit one controlled first-admin promotion from the Supabase SQL Editor.
-- auth.uid() must be NULL, the transaction-local flag must be enabled, and
-- no super admin may already exist. Authenticated clients cannot self-promote.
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

-- Replace only the exact account row seeded by the original setup migration.
-- If it was already edited in the dashboard, leave the current account alone.
update public.bank_accounts
set is_primary = false
where is_primary and bank_name = 'First Bank' and account_number = '0000000000';

update public.bank_accounts
set bank_name = 'FCMB',
    account_name = 'Romfawz Global Limited',
    account_number = '2002951583',
    is_active = true,
    is_primary = true,
    instructions = 'Use the Romfawz payment reference as your transfer narration.'
where bank_name = 'First Bank' and account_number = '0000000000';
