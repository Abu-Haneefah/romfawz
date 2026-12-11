-- Keep a pilgrim's registered program details visible if the program is later archived.
drop policy if exists "packages public active read" on public.packages;
create policy "packages public active read" on public.packages
for select to anon, authenticated
using (
  is_active
  or public.is_super_admin()
  or exists (
    select 1
    from public.applications
    where applications.package_id = packages.id
      and applications.user_id = auth.uid()
  )
);
