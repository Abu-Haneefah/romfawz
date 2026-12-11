-- Save each pilgrim's chosen payment plan with their program application.
alter table public.applications
  add column if not exists payment_plan text not null default 'full',
  add column if not exists installment_count smallint;

alter table public.applications
  drop constraint if exists applications_payment_plan_check;

alter table public.applications
  add constraint applications_payment_plan_check
  check (
    (payment_plan = 'full' and installment_count is null)
    or (payment_plan = 'installments' and installment_count is not null and installment_count between 2 and 12)
  );
