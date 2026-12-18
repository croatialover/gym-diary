# Gym Diary

Workout log that tracks your maxes, estimates your 1RM and suggests the next weight to lift.

Live: https://gym-diary-delta.vercel.app

Next.js 16 · Tailwind v4 · shadcn/ui · Supabase

## Run locally

1. Create a Supabase project and run the SQL files in `supabase/migrations/` in order.
2. Add `.env.local` with `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
3. Start it:

```bash
npm install
npm run dev
```
