-- Remove calorie tracking — gym diary is training-focused, not dietary logging.

drop table if exists public.daily_nutrition cascade;

alter table public.profiles
  drop column if exists target_calories;
