"use client";

import { ExerciseHistoryProvider } from "@/components/exercises/exercise-history-provider";

export function AppClientShell({ children }: { children: React.ReactNode }) {
  return <ExerciseHistoryProvider>{children}</ExerciseHistoryProvider>;
}
