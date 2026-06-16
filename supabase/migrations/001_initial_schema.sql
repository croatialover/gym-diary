-- Gym Diary: initial schema with Row Level Security
-- Run this in the Supabase SQL Editor or via supabase db push

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table public.profiles (
  id uuid references auth.users on delete cascade primary key,
  updated_at timestamptz not null default now(),
  target_calories integer not null default 2500
);

create table public.exercises (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users on delete cascade not null,
  name text not null,
  category text not null,
  created_at timestamptz not null default now(),
  unique (user_id, name)
);

create table public.workout_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users on delete cascade not null,
  exercise_id uuid references public.exercises on delete cascade not null,
  weight numeric not null check (weight > 0),
  reps integer not null check (reps > 0),
  sets integer not null default 1 check (sets > 0),
  date date not null default current_date,
  estimated_1rm numeric not null check (estimated_1rm > 0),
  created_at timestamptz not null default now()
);

create table public.daily_nutrition (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users on delete cascade not null,
  date date not null default current_date,
  calories_consumed integer not null default 0 check (calories_consumed >= 0),
  unique (user_id, date)
);

-- ---------------------------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------------------------

create index workout_logs_user_id_date_idx on public.workout_logs (user_id, date desc);
create index workout_logs_exercise_id_date_idx on public.workout_logs (exercise_id, date desc);
create index exercises_user_id_idx on public.exercises (user_id);
create index daily_nutrition_user_id_date_idx on public.daily_nutrition (user_id, date desc);

-- ---------------------------------------------------------------------------
-- Auto-create profile on sign-up
-- ---------------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id)
  values (new.id);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.exercises enable row level security;
alter table public.workout_logs enable row level security;
alter table public.daily_nutrition enable row level security;

-- profiles
create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id);

-- exercises
create policy "Users can view own exercises"
  on public.exercises for select
  using (auth.uid() = user_id);

create policy "Users can insert own exercises"
  on public.exercises for insert
  with check (auth.uid() = user_id);

create policy "Users can update own exercises"
  on public.exercises for update
  using (auth.uid() = user_id);

create policy "Users can delete own exercises"
  on public.exercises for delete
  using (auth.uid() = user_id);

-- workout_logs
create policy "Users can view own workout logs"
  on public.workout_logs for select
  using (auth.uid() = user_id);

create policy "Users can insert own workout logs"
  on public.workout_logs for insert
  with check (auth.uid() = user_id);

create policy "Users can update own workout logs"
  on public.workout_logs for update
  using (auth.uid() = user_id);

create policy "Users can delete own workout logs"
  on public.workout_logs for delete
  using (auth.uid() = user_id);

-- daily_nutrition
create policy "Users can view own nutrition"
  on public.daily_nutrition for select
  using (auth.uid() = user_id);

create policy "Users can insert own nutrition"
  on public.daily_nutrition for insert
  with check (auth.uid() = user_id);

create policy "Users can update own nutrition"
  on public.daily_nutrition for update
  using (auth.uid() = user_id);

create policy "Users can delete own nutrition"
  on public.daily_nutrition for delete
  using (auth.uid() = user_id);
