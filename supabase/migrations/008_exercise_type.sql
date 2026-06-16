-- Movement type for exercises (used in progression rules and analytics)

create type public.exercise_type as enum ('compound', 'isolation', 'calisthenic');

alter table public.exercises
  add column exercise_type public.exercise_type not null default 'compound';

comment on column public.exercises.exercise_type is
  'compound | isolation | calisthenic — for progression and load recommendations';
