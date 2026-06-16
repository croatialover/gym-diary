-- Workout sessions: active sync + completed history with duration/summary

create table public.workout_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  plan_day_id uuid references public.plan_days on delete set null,
  plan_day_name text not null,
  status text not null default 'active'
    check (status in ('active', 'completed', 'cancelled')),
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  duration_seconds integer check (duration_seconds is null or duration_seconds >= 0),
  rest_timer_enabled boolean not null default true,
  rest_seconds integer not null default 90 check (rest_seconds >= 15 and rest_seconds <= 600),
  draft_state jsonb not null default '{"exercises":[]}'::jsonb,
  total_sets integer check (total_sets is null or total_sets >= 0),
  total_volume_kg numeric check (total_volume_kg is null or total_volume_kg >= 0),
  workout_date date not null default current_date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index workout_sessions_one_active_per_user_idx
  on public.workout_sessions (user_id)
  where status = 'active';

create index workout_sessions_user_status_finished_idx
  on public.workout_sessions (user_id, status, finished_at desc nulls last);

create index workout_sessions_user_workout_date_idx
  on public.workout_sessions (user_id, workout_date desc);

alter table public.workout_logs
  add column if not exists workout_session_id uuid
  references public.workout_sessions (id) on delete set null;

create index if not exists workout_logs_session_id_idx
  on public.workout_logs (workout_session_id);

alter table public.workout_sessions enable row level security;

create policy "Users can view own workout sessions"
  on public.workout_sessions for select
  using (auth.uid() = user_id);

create policy "Users can insert own workout sessions"
  on public.workout_sessions for insert
  with check (auth.uid() = user_id);

create policy "Users can update own workout sessions"
  on public.workout_sessions for update
  using (auth.uid() = user_id);

create policy "Users can delete own workout sessions"
  on public.workout_sessions for delete
  using (auth.uid() = user_id);
