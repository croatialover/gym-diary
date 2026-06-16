import type { Exercise } from "@/lib/types";
import type { SessionExercise } from "@/lib/workout-session";

export function resolveExerciseNotes(
  sessionExercise: Pick<SessionExercise, "exerciseId" | "notes">,
  exercises: Pick<Exercise, "id" | "notes">[]
): string | null {
  const fromSession = sessionExercise.notes?.trim();
  if (fromSession) return fromSession;
  return exercises.find((e) => e.id === sessionExercise.exerciseId)?.notes?.trim() || null;
}
