-- Per-user onboarding guidance completion (syncs across devices)

alter table public.profiles
  add column if not exists guidance_completed text[] not null default '{}';

comment on column public.profiles.guidance_completed is
  'Onboarding page keys the user has dismissed: dashboard, exercises, plan, workout';
