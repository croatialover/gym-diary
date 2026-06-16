# Gym Diary

A personalized, account-based gym diary and performance tracking app built with **Next.js**, **Tailwind CSS**, **shadcn/ui**, and **Supabase**.

Production deploys automatically on push to `main` via [Vercel](https://gym-diary-delta.vercel.app).

## Features

- **Authentication** — Sign up, sign in, and sign out via Supabase Auth
- **Current Maximums** — Max weight and Epley-estimated 1RM per exercise
- **Next Workout Targets** — Progressive overload suggestions (+2.5 kg or 5% when rep goal is met)
- **Session History** — Completed workouts with full set logs and progress deltas
- **Performance Insights** — Dynamic alerts for overload readiness and PRs

## Tech Stack

| Layer | Technology |
|-------|------------|
| Framework | Next.js 16 (App Router) |
| Styling | Tailwind CSS v4 |
| UI | shadcn/ui, Lucide React |
| Backend | Supabase (PostgreSQL + Auth) |
| Language | TypeScript |

## Getting Started

### 1. Clone and install

```bash
cd gym-diary
npm install
```

### 2. Set up Supabase

1. Create a project at [supabase.com](https://supabase.com)
2. Copy `.env.local.example` to `.env.local` and fill in your credentials:

```bash
cp .env.local.example .env.local
```

3. Run the migration in the **Supabase SQL Editor**:

```
supabase/migrations/001_initial_schema.sql
```

### 3. Run the dev server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Project Structure

```
app/
  actions/          # Server actions (auth, workouts, plan)
  dashboard/        # Main dashboard page (server component)
  login/ signup/    # Auth pages
  auth/callback/    # OAuth / email confirmation callback
components/
  auth/             # Auth form
  dashboard/        # Dashboard cards, dialogs, ring chart
  ui/               # shadcn/ui primitives
lib/
  calculations.ts   # Epley 1RM, progressive overload
  insights.ts       # Dynamic insight generation
  queries.ts        # Data aggregation helpers
  types.ts          # Shared TypeScript types
utils/supabase/
  client.ts         # Browser Supabase client
  server.ts         # Server Supabase client
  proxy.ts          # Session refresh + route protection (Next.js 16+)
supabase/migrations/
  001_initial_schema.sql
```

## Core Formulas

**Estimated 1RM (Epley):**

```
1RM = weight × (1 + reps / 30)
```

**Progressive Overload:**

When last session reps ≥ 10 (default goal), next target weight = `max(previous + 2.5 kg, previous × 1.05)`.

## Database Tables

| Table | Purpose |
|-------|---------|
| `profiles` | User settings (`display_name`, onboarding state) |
| `exercises` | User-defined exercise library |
| `workout_logs` | Set logs with computed `estimated_1rm` |
| `workout_sessions` | Active and completed workout sessions |
| `training_plans` | Multi-day training plans |

All tables have Row Level Security — users can only access their own data.

## License

MIT
