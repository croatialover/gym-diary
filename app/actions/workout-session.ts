"use server";

import { revalidatePath } from "next/cache";
import { calculateEstimated1RM, todayISO } from "@/lib/calculations";
import type { ExerciseType } from "@/lib/exercise-types";
import {
  activeSessionToDraft,
  mergeSessionExercises,
  parseWorkoutSessionRow,
  rowToActiveSession,
  rowToHistoryItem,
  type WorkoutSessionDetail,
  type WorkoutSessionHistoryItem,
} from "@/lib/workout-session-db";
import type { ActiveWorkoutSession, SessionExercise } from "@/lib/workout-session";
import { buildWorkoutSummary } from "@/lib/workout-summary";
import { buildPlanDayComparison } from "@/lib/progress-analytics";
import { createClient } from "@/utils/supabase/server";
import type { Json } from "@/lib/database.types";

function revalidateWorkoutPaths() {
  revalidatePath("/workout");
  revalidatePath("/dashboard");
  revalidatePath("/exercises");
}

type SessionLogRow = {
  id: string;
  exercise_id: string;
  weight: number;
  reps: number;
  exercises: {
    name: string;
    category: string;
    exercise_type: ExerciseType;
  } | null;
};

async function buildSessionDetailFromLogs(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  sessionRow: Parameters<typeof parseWorkoutSessionRow>[0]
): Promise<WorkoutSessionDetail | null> {
  const parsed = parseWorkoutSessionRow(sessionRow);
  if (
    parsed.status !== "completed" ||
    !parsed.finished_at ||
    parsed.duration_seconds == null
  ) {
    return null;
  }

  const { data: logs } = await supabase
    .from("workout_logs")
    .select("id, exercise_id, weight, reps, exercises(name, category, exercise_type)")
    .eq("workout_session_id", parsed.id)
    .eq("user_id", userId)
    .order("created_at", { ascending: true });

  const byExercise = new Map<
    string,
    WorkoutSessionDetail["exercises"][number]
  >();

  for (const log of (logs ?? []) as SessionLogRow[]) {
    let entry = byExercise.get(log.exercise_id);
    if (!entry) {
      entry = {
        exerciseId: log.exercise_id,
        name: log.exercises?.name ?? "Unknown",
        exerciseType: log.exercises?.exercise_type ?? "compound",
        sets: [],
      };
      byExercise.set(log.exercise_id, entry);
    }
    entry.sets.push({
      logId: log.id,
      weight: Number(log.weight),
      reps: log.reps,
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

  return {
    id: parsed.id,
    planDayName: parsed.plan_day_name,
    startedAt: parsed.started_at,
    finishedAt: parsed.finished_at,
    workoutDate: parsed.workout_date,
    durationSeconds: parsed.duration_seconds,
    exercises,
    totalSets,
    totalVolumeKg,
  };
}

export async function getActiveWorkoutSession(): Promise<ActiveWorkoutSession | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data } = await supabase
    .from("workout_sessions")
    .select("*")
    .eq("user_id", user.id)
    .eq("status", "active")
    .maybeSingle();

  if (!data) return null;
  return rowToActiveSession(data);
}

export async function hasActiveWorkoutSession(): Promise<boolean> {
  const session = await getActiveWorkoutSession();
  return session != null;
}

export async function listWorkoutSessionHistory(
  limit = 50
): Promise<WorkoutSessionHistoryItem[]> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];

  const { data } = await supabase
    .from("workout_sessions")
    .select("*")
    .eq("user_id", user.id)
    .eq("status", "completed")
    .order("finished_at", { ascending: false })
    .limit(limit);

  return (data ?? [])
    .map((row) => rowToHistoryItem(row))
    .filter(Boolean) as WorkoutSessionHistoryItem[];
}

export async function getWorkoutSessionDetail(
  sessionId: string
): Promise<{ detail?: WorkoutSessionDetail; error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const { data, error } = await supabase
    .from("workout_sessions")
    .select("*")
    .eq("id", sessionId)
    .eq("user_id", user.id)
    .eq("status", "completed")
    .maybeSingle();

  if (error) return { error: error.message };
  if (!data) return { error: "Workout not found" };

  const detail = await buildSessionDetailFromLogs(supabase, user.id, data);
  if (!detail) return { error: "Workout not found" };

  return { detail };
}

export async function deleteCompletedWorkoutSession(
  sessionId: string
): Promise<{ success?: true; error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const { data: session, error: fetchError } = await supabase
    .from("workout_sessions")
    .select("id, status")
    .eq("id", sessionId)
    .eq("user_id", user.id)
    .eq("status", "completed")
    .maybeSingle();

  if (fetchError) return { error: fetchError.message };
  if (!session) return { error: "Workout not found" };

  const { error: logsError } = await supabase
    .from("workout_logs")
    .delete()
    .eq("workout_session_id", sessionId)
    .eq("user_id", user.id);

  if (logsError) return { error: logsError.message };

  const { error: sessionError } = await supabase
    .from("workout_sessions")
    .delete()
    .eq("id", sessionId)
    .eq("user_id", user.id);

  if (sessionError) return { error: sessionError.message };

  revalidateWorkoutPaths();
  return { success: true };
}

export async function startWorkoutSession(payload: {
  planDayId: string | null;
  planDayName: string;
  startedAt: string;
  restTimerEnabled: boolean;
  restSeconds: number;
  exercises: SessionExercise[];
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const { data: existing } = await supabase
    .from("workout_sessions")
    .select("id")
    .eq("user_id", user.id)
    .eq("status", "active")
    .maybeSingle();

  if (existing) {
    return { error: "You already have an active workout. Resume it on the Workout page." };
  }

  const { data, error } = await supabase
    .from("workout_sessions")
    .insert({
      user_id: user.id,
      plan_day_id: payload.planDayId,
      plan_day_name: payload.planDayName,
      status: "active",
      started_at: payload.startedAt,
      rest_timer_enabled: payload.restTimerEnabled,
      rest_seconds: payload.restSeconds,
      draft_state: { exercises: payload.exercises } as unknown as Json,
      workout_date: todayISO(),
      updated_at: new Date().toISOString(),
    })
    .select("*")
    .single();

  if (error) return { error: error.message };

  revalidateWorkoutPaths();
  return { session: rowToActiveSession(data) };
}

export async function syncWorkoutSession(session: ActiveWorkoutSession) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const { error } = await supabase
    .from("workout_sessions")
    .update({
      plan_day_id: session.planDayId,
      plan_day_name: session.planDayName,
      rest_timer_enabled: session.restTimerEnabled,
      rest_seconds: session.restSeconds,
      draft_state: activeSessionToDraft(session) as unknown as Json,
      updated_at: new Date().toISOString(),
    })
    .eq("id", session.id)
    .eq("user_id", user.id)
    .eq("status", "active");

  if (error) return { error: error.message };
  return { ok: true };
}

export async function completeWorkoutSession(
  session: ActiveWorkoutSession,
  finishedAt: string
) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const summary = buildWorkoutSummary(
    session.planDayName,
    session.startedAt,
    session.exercises,
    finishedAt
  );

  const durationSeconds = Math.max(
    0,
    Math.floor(
      (new Date(finishedAt).getTime() - new Date(session.startedAt).getTime()) / 1000
    )
  );

  const { data: priorSession } = await supabase
    .from("workout_sessions")
    .select("*")
    .eq("user_id", user.id)
    .eq("status", "completed")
    .eq("plan_day_name", session.planDayName)
    .neq("id", session.id)
    .order("finished_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const comparison = buildPlanDayComparison(
    session.exercises,
    {
      totalSets: summary.totalSets,
      totalVolumeKg: summary.totalVolumeKg,
      durationSeconds,
    },
    priorSession
  );

  const summaryWithComparison = comparison
    ? { ...summary, comparison }
    : summary;

  const loggedExercises = session.exercises.filter((e) => e.sets.length > 0);
  const rows = loggedExercises.flatMap((ex) =>
    ex.sets.map((set) => ({
      user_id: user.id,
      exercise_id: ex.exerciseId,
      weight: set.weight,
      reps: set.reps,
      sets: 1,
      date: todayISO(),
      estimated_1rm: calculateEstimated1RM(set.weight, set.reps),
      workout_session_id: session.id,
    }))
  );

  if (rows.length === 0) return { error: "No sets to save" };

  const { error: clearLogsError } = await supabase
    .from("workout_logs")
    .delete()
    .eq("workout_session_id", session.id)
    .eq("user_id", user.id);

  if (clearLogsError) return { error: clearLogsError.message };

  const { error: logsError } = await supabase.from("workout_logs").insert(rows);
  if (logsError) return { error: logsError.message };

  const { error: sessionError } = await supabase
    .from("workout_sessions")
    .update({
      status: "completed",
      finished_at: finishedAt,
      duration_seconds: durationSeconds,
      total_sets: summary.totalSets,
      total_volume_kg: summary.totalVolumeKg,
      draft_state: activeSessionToDraft(session) as unknown as Json,
      updated_at: new Date().toISOString(),
    })
    .eq("id", session.id)
    .eq("user_id", user.id)
    .eq("status", "active");

  if (sessionError) return { error: sessionError.message };

  revalidateWorkoutPaths();
  return { success: true, summary: summaryWithComparison };
}

export async function cancelWorkoutSession(sessionId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const { error } = await supabase
    .from("workout_sessions")
    .update({
      status: "cancelled",
      finished_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", sessionId)
    .eq("user_id", user.id)
    .eq("status", "active");

  if (error) return { error: error.message };

  revalidateWorkoutPaths();
  return { success: true };
}

/** One-time: import a localStorage session into the DB. */
export async function migrateLocalWorkoutSession(session: ActiveWorkoutSession) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const { data: existing } = await supabase
    .from("workout_sessions")
    .select("id")
    .eq("user_id", user.id)
    .eq("status", "active")
    .maybeSingle();

  if (existing) {
    const dbSession = await getActiveWorkoutSession();
    if (!dbSession) return { error: "Active session missing" };

    const merged: ActiveWorkoutSession = {
      ...dbSession,
      exercises: mergeSessionExercises(session.exercises, dbSession.exercises),
      restTimerEnabled: session.restTimerEnabled,
      restSeconds: session.restSeconds,
    };

    const localHasMoreSets = session.exercises.some((localEx) => {
      const remoteEx = dbSession.exercises.find(
        (e) => e.exerciseId === localEx.exerciseId
      );
      return localEx.sets.length > (remoteEx?.sets.length ?? 0);
    });

    if (localHasMoreSets) {
      const syncResult = await syncWorkoutSession(merged);
      if (syncResult.error) return { error: syncResult.error };
    }

    return { session: merged };
  }

  const isUuid =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      session.id
    );

  const { data, error } = await supabase
    .from("workout_sessions")
    .insert({
      ...(isUuid ? { id: session.id } : {}),
      user_id: user.id,
      plan_day_id: session.planDayId,
      plan_day_name: session.planDayName,
      status: "active",
      started_at: session.startedAt,
      rest_timer_enabled: session.restTimerEnabled,
      rest_seconds: session.restSeconds,
      draft_state: activeSessionToDraft(session) as unknown as Json,
      workout_date: todayISO(),
      updated_at: new Date().toISOString(),
    })
    .select("*")
    .single();

  if (error) return { error: error.message };

  revalidateWorkoutPaths();
  return { session: rowToActiveSession(data) };
}
