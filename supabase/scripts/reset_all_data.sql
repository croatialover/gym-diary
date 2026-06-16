-- Wipe all app data + auth users for local/dev retesting.
--
-- Run from project root:
--   npm run db:reset
--
-- Or manually (linked remote project):
--   supabase db query --linked -f supabase/scripts/reset_all_data.sql
--
-- Or paste this file into Supabase Dashboard → SQL Editor.
--
-- NOT valid: supabase scripts reset_all_data  (no "scripts" subcommand)
--
-- WARNING: Deletes EVERY user and ALL data. Production use only if you mean it.

-- Public tables (order matters less when auth.users cascade exists, but explicit is clear)
truncate table public.workout_sessions cascade;
truncate table public.plan_day_exercises cascade;
truncate table public.plan_days cascade;
truncate table public.training_plans cascade;
truncate table public.workout_logs cascade;
truncate table public.exercises cascade;
truncate table public.profiles cascade;

-- Removes all sign-ups so you can reuse test emails
delete from auth.users;
