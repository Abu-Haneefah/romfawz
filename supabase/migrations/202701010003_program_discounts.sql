alter table public.packages
  add column if not exists discount_percent numeric(5,2) not null default 0
    check (discount_percent >= 0 and discount_percent < 100),
  add column if not exists original_price numeric(12,2)
    check (original_price is null or original_price > 0);
