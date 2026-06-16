-- Allow bodyweight (0 kg additional load) for calisthenics

alter table public.workout_logs
  drop constraint if exists workout_logs_weight_check;

alter table public.workout_logs
  add constraint workout_logs_weight_check check (weight >= 0);
