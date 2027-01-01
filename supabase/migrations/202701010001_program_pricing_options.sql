alter table public.packages drop constraint if exists packages_type_check;
alter table public.packages add constraint packages_type_check
  check (type in ('hajj', 'umrah', 'hotel', 'visa', 'other'));

alter table public.packages
  add column if not exists pricing_mode text not null default 'fixed'
    check (pricing_mode in ('fixed', 'tiers', 'quote')),
  add column if not exists pricing_tiers jsonb not null default '[]'::jsonb
    check (jsonb_typeof(pricing_tiers) = 'array'),
  add column if not exists image_urls jsonb not null default '[]'::jsonb
    check (jsonb_typeof(image_urls) = 'array');

update public.packages set pricing_mode = 'quote'
where price = 0 and pricing_mode = 'fixed';

alter table public.applications
  add column if not exists selected_tier text,
  add column if not exists selected_room text,
  add column if not exists agreed_price numeric(12,2)
    check (agreed_price is null or agreed_price > 0);

create or replace view public.application_balances with (security_invoker = true) as
select a.id as application_id,
  coalesce(a.agreed_price, case when pkg.pricing_mode = 'fixed' then pkg.price else 0 end, 0)::numeric(12,2) as total_price,
  coalesce(sum(p.amount_confirmed) filter (where p.status = 'confirmed'), 0)::numeric(12,2) as total_confirmed,
  coalesce(sum(p.amount_declared) filter (where p.status in ('pending_confirmation','needs_info')), 0)::numeric(12,2) as total_pending,
  greatest(coalesce(a.agreed_price, case when pkg.pricing_mode = 'fixed' then pkg.price else 0 end, 0) - coalesce(sum(p.amount_confirmed) filter (where p.status = 'confirmed'), 0), 0)::numeric(12,2) as balance_remaining,
  case when coalesce(sum(p.amount_confirmed) filter (where p.status = 'confirmed'), 0) = 0 then 'unpaid'
    when coalesce(sum(p.amount_confirmed) filter (where p.status = 'confirmed'), 0) < coalesce(a.agreed_price, case when pkg.pricing_mode = 'fixed' then pkg.price else 0 end, 0) then 'partial'
    when coalesce(sum(p.amount_confirmed) filter (where p.status = 'confirmed'), 0) = coalesce(a.agreed_price, case when pkg.pricing_mode = 'fixed' then pkg.price else 0 end, 0) then 'paid' else 'overpaid' end as payment_status
from public.applications a left join public.packages pkg on pkg.id = a.package_id
left join public.payments p on p.application_id = a.id
group by a.id, a.agreed_price, pkg.price, pkg.pricing_mode;
