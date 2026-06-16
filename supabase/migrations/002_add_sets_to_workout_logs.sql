-- Add sets count to workout logs (weight × reps × sets per entry)
alter table public.workout_logs
  add column if not exists sets integer not null default 1 check (sets > 0);
