-- Account-wide weight display preference (storage remains kg)
alter table public.profiles
  add column if not exists weight_unit text not null default 'kg'
  check (weight_unit in ('kg', 'lb'));

comment on column public.profiles.weight_unit is
  'User preference for displaying and entering weights (kg or lb).';
