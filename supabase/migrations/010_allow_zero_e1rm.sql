-- Bodyweight sets have no meaningful e1RM — allow zero

alter table public.workout_logs
  drop constraint if exists workout_logs_estimated_1rm_check;

alter table public.workout_logs
  add constraint workout_logs_estimated_1rm_check check (estimated_1rm >= 0);
