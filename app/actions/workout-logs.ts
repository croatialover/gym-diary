"use server";

import { revalidatePath } from "next/cache";
import { calculateEstimated1RM } from "@/lib/calculations";
import type { ExerciseType } from "@/lib/exercise-types";
import { rebuildCompletedSessionFromLogs } from "@/lib/sync-session-from-logs";
import { createClient } from "@/utils/supabase/server";

function revalidateWorkoutData() {
  revalidatePath("/dashboard");
  revalidatePath("/workout");
  revalidatePath("/exercises");
}

function validateLogInput(
  weight: number,
  reps: number,
  exerciseType: ExerciseType
): string | null {
  if (isNaN(reps) || reps <= 0) return "Reps must be at least 1";
  if (isNaN(weight)) return "Invalid weight";

  if (exerciseType === "calisthenic") {
    if (weight < 0) return "Added weight cannot be negative";
    return null;
  }

  if (weight <= 0) return "Weight must be greater than 0";
  return null;
}

export async function updateWorkoutLog(
  logId: string,
  payload: { weight: number; reps: number }
): Promise<{ success?: true; sessionDeleted?: boolean; error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const { data: existing, error: fetchError } = await supabase
    .from("workout_logs")
    .select("id, workout_session_id, exercise_id")
    .eq("id", logId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (fetchError) return { error: fetchError.message };
  if (!existing) return { error: "Set not found" };

  const { data: exercise, error: exerciseError } = await supabase
    .from("exercises")
    .select("exercise_type")
    .eq("id", existing.exercise_id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (exerciseError) return { error: exerciseError.message };

  const exerciseType = (exercise?.exercise_type as ExerciseType | undefined) ?? "compound";
  const validationError = validateLogInput(payload.weight, payload.reps, exerciseType);
  if (validationError) return { error: validationError };

  const { error: updateError } = await supabase
    .from("workout_logs")
    .update({
      weight: payload.weight,
      reps: payload.reps,
      estimated_1rm: calculateEstimated1RM(payload.weight, payload.reps),
    })
    .eq("id", logId)
    .eq("user_id", user.id);

  if (updateError) return { error: updateError.message };

  let sessionDeleted = false;
  if (existing.workout_session_id) {
    const sync = await rebuildCompletedSessionFromLogs(
      supabase,
      user.id,
      existing.workout_session_id
    );
    if (sync.error) return { error: sync.error };
    sessionDeleted = sync.deleted;
  }

  revalidateWorkoutData();
  return { success: true, sessionDeleted };
}

export async function deleteWorkoutLog(
  logId: string
): Promise<{ success?: true; sessionDeleted?: boolean; error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const { data: existing, error: fetchError } = await supabase
    .from("workout_logs")
    .select("id, workout_session_id")
    .eq("id", logId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (fetchError) return { error: fetchError.message };
  if (!existing) return { error: "Set not found" };

  const sessionId = existing.workout_session_id;

  const { error: deleteError } = await supabase
    .from("workout_logs")
    .delete()
    .eq("id", logId)
    .eq("user_id", user.id);

  if (deleteError) return { error: deleteError.message };

  let sessionDeleted = false;
  if (sessionId) {
    const sync = await rebuildCompletedSessionFromLogs(supabase, user.id, sessionId);
    if (sync.error) return { error: sync.error };
    sessionDeleted = sync.deleted;
  }

  revalidateWorkoutData();
  return { success: true, sessionDeleted };
}

export async function addWorkoutLogToSession(
  sessionId: string,
  exerciseId: string,
  payload: { weight: number; reps: number }
): Promise<{ success?: true; error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const { data: session, error: sessionError } = await supabase
    .from("workout_sessions")
    .select("id, status, workout_date")
    .eq("id", sessionId)
    .eq("user_id", user.id)
    .eq("status", "completed")
    .maybeSingle();

  if (sessionError) return { error: sessionError.message };
  if (!session) return { error: "Workout not found" };

  const { data: exercise, error: exerciseError } = await supabase
    .from("exercises")
    .select("exercise_type")
    .eq("id", exerciseId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (exerciseError) return { error: exerciseError.message };
  if (!exercise) return { error: "Exercise not found" };

  const exerciseType = (exercise.exercise_type as ExerciseType | undefined) ?? "compound";
  const validationError = validateLogInput(payload.weight, payload.reps, exerciseType);
  if (validationError) return { error: validationError };

  const { error: insertError } = await supabase.from("workout_logs").insert({
    user_id: user.id,
    exercise_id: exerciseId,
    weight: payload.weight,
    reps: payload.reps,
    sets: 1,
    date: session.workout_date,
    estimated_1rm: calculateEstimated1RM(payload.weight, payload.reps),
    workout_session_id: sessionId,
  });

  if (insertError) return { error: insertError.message };

  const sync = await rebuildCompletedSessionFromLogs(supabase, user.id, sessionId);
  if (sync.error) return { error: sync.error };

  revalidateWorkoutData();
  return { success: true };
}
