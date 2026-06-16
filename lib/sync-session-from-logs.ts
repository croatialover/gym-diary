import type { SupabaseClient } from "@supabase/supabase-js";
import type { ExerciseType } from "@/lib/exercise-types";
import type { SessionExercise } from "@/lib/workout-session";

type LogRow = {
  exercise_id: string;
  weight: number;
  reps: number;
  created_at: string;
  exercises: {
    name: string;
    category: string;
    exercise_type: ExerciseType;
    notes: string | null;
  } | null;
};

/** Rebuild completed session draft_state + totals from linked workout_logs. */
export async function rebuildCompletedSessionFromLogs(
  supabase: SupabaseClient,
  userId: string,
  sessionId: string
): Promise<{ deleted: boolean; error?: string }> {
  const { data: session, error: sessionError } = await supabase
    .from("workout_sessions")
    .select("id, status")
    .eq("id", sessionId)
    .eq("user_id", userId)
    .eq("status", "completed")
    .maybeSingle();

  if (sessionError) return { deleted: false, error: sessionError.message };
  if (!session) return { deleted: false, error: "Session not found" };

  const { data: logs, error: logsError } = await supabase
    .from("workout_logs")
    .select(
      "exercise_id, weight, reps, created_at, exercises(name, category, exercise_type, notes)"
    )
    .eq("workout_session_id", sessionId)
    .eq("user_id", userId)
    .order("created_at", { ascending: true });

  if (logsError) return { deleted: false, error: logsError.message };

  if (!logs?.length) {
    const { error: deleteError } = await supabase
      .from("workout_sessions")
      .delete()
      .eq("id", sessionId)
      .eq("user_id", userId);

    if (deleteError) return { deleted: false, error: deleteError.message };
    return { deleted: true };
  }

  const byExercise = new Map<string, SessionExercise>();

  for (const log of (logs ?? []) as unknown as LogRow[]) {
    let entry = byExercise.get(log.exercise_id);
    if (!entry) {
      entry = {
        exerciseId: log.exercise_id,
        name: log.exercises?.name ?? "Unknown",
        category: log.exercises?.category ?? "",
        exerciseType: log.exercises?.exercise_type ?? "compound",
        notes: log.exercises?.notes ?? null,
        completed: true,
        sets: [],
      };
      byExercise.set(log.exercise_id, entry);
    }
    entry.sets.push({
      weight: Number(log.weight),
      reps: log.reps,
      loggedAt: log.created_at,
    });
  }

  const exercises = Array.from(byExercise.values());
  let totalSets = 0;
  let totalVolumeKg = 0;

  for (const exercise of exercises) {
    for (const set of exercise.sets) {
      totalSets += 1;
      totalVolumeKg += set.weight * set.reps;
    }
  }

  const { error: updateError } = await supabase
    .from("workout_sessions")
    .update({
      draft_state: { exercises },
      total_sets: totalSets,
      total_volume_kg: totalVolumeKg,
      updated_at: new Date().toISOString(),
    })
    .eq("id", sessionId)
    .eq("user_id", userId);

  if (updateError) return { deleted: false, error: updateError.message };
  return { deleted: false };
}
