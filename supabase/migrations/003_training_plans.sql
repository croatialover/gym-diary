-- Training plan architecture: plans → days → day exercises
-- Extends exercises with optional notes; keeps existing workout_logs

-- Optional notes on exercises
alter table public.exercises
  add column if not exists notes text;

-- ---------------------------------------------------------------------------
-- Training plans (one active plan per user enforced in app layer)
-- ---------------------------------------------------------------------------

create table public.training_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users on delete cascade not null,
  name text not null default 'My Program',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.plan_days (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid references public.training_plans on delete cascade not null,
  name text not null,
  focus_muscles text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.plan_day_exercises (
  id uuid primary key default gen_random_uuid(),
  plan_day_id uuid references public.plan_days on delete cascade not null,
  exercise_id uuid references public.exercises on delete cascade not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  unique (plan_day_id, exercise_id)
);

-- ---------------------------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------------------------

create index training_plans_user_id_idx on public.training_plans (user_id);
create index plan_days_plan_id_idx on public.plan_days (plan_id, sort_order);
create index plan_day_exercises_day_id_idx on public.plan_day_exercises (plan_day_id, sort_order);

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------

alter table public.training_plans enable row level security;
alter table public.plan_days enable row level security;
alter table public.plan_day_exercises enable row level security;

create policy "Users can view own training plans"
  on public.training_plans for select using (auth.uid() = user_id);
create policy "Users can insert own training plans"
  on public.training_plans for insert with check (auth.uid() = user_id);
create policy "Users can update own training plans"
  on public.training_plans for update using (auth.uid() = user_id);
create policy "Users can delete own training plans"
  on public.training_plans for delete using (auth.uid() = user_id);

create policy "Users can view own plan days"
  on public.plan_days for select
  using (exists (
    select 1 from public.training_plans p
    where p.id = plan_days.plan_id and p.user_id = auth.uid()
  ));
create policy "Users can insert own plan days"
  on public.plan_days for insert
  with check (exists (
    select 1 from public.training_plans p
    where p.id = plan_days.plan_id and p.user_id = auth.uid()
  ));
create policy "Users can update own plan days"
  on public.plan_days for update
  using (exists (
    select 1 from public.training_plans p
    where p.id = plan_days.plan_id and p.user_id = auth.uid()
  ));
create policy "Users can delete own plan days"
  on public.plan_days for delete
  using (exists (
    select 1 from public.training_plans p
    where p.id = plan_days.plan_id and p.user_id = auth.uid()
  ));

create policy "Users can view own plan day exercises"
  on public.plan_day_exercises for select
  using (exists (
    select 1 from public.plan_days d
    join public.training_plans p on p.id = d.plan_id
    where d.id = plan_day_exercises.plan_day_id and p.user_id = auth.uid()
  ));
create policy "Users can insert own plan day exercises"
  on public.plan_day_exercises for insert
  with check (exists (
    select 1 from public.plan_days d
    join public.training_plans p on p.id = d.plan_id
    where d.id = plan_day_exercises.plan_day_id and p.user_id = auth.uid()
  ));
create policy "Users can update own plan day exercises"
  on public.plan_day_exercises for update
  using (exists (
    select 1 from public.plan_days d
    join public.training_plans p on p.id = d.plan_id
    where d.id = plan_day_exercises.plan_day_id and p.user_id = auth.uid()
  ));
create policy "Users can delete own plan day exercises"
  on public.plan_day_exercises for delete
  using (exists (
    select 1 from public.plan_days d
    join public.training_plans p on p.id = d.plan_id
    where d.id = plan_day_exercises.plan_day_id and p.user_id = auth.uid()
  ));
