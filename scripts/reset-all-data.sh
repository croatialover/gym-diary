#!/usr/bin/env bash
# Wipe all app data + auth users on the linked Supabase project.
# Usage: npm run db:reset
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

if ! command -v supabase >/dev/null 2>&1; then
  echo "Error: supabase CLI not found. Install: https://supabase.com/docs/guides/cli"
  exit 1
fi

echo "Resetting all gym-diary data on the linked Supabase project..."
echo "(Not 'supabase scripts …' — use: npm run db:reset)"
echo ""

supabase db query --linked -f supabase/scripts/reset_all_data.sql

echo ""
echo "Done. All users and workout data removed."
