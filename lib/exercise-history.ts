import type { ExerciseLogEntry } from "@/app/actions/exercise-history";

export interface ExerciseLogDayGroup {
  date: string;
  sets: ExerciseLogEntry[];
}

export function groupExerciseLogsByDate(logs: ExerciseLogEntry[]): ExerciseLogDayGroup[] {
  const map = new Map<string, ExerciseLogEntry[]>();

  for (const log of logs) {
    const existing = map.get(log.date);
    if (existing) {
      existing.push(log);
      continue;
    }
    map.set(log.date, [log]);
  }

  return Array.from(map.entries())
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([date, sets]) => ({ date, sets }));
}
