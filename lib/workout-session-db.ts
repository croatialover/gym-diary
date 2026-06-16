import type { ActiveWorkoutSession, SessionExercise } from "@/lib/workout-session";
import { buildWorkoutSummary, type WorkoutSummaryData } from "@/lib/workout-summary";

export type WorkoutSessionStatus = "active" | "completed" | "cancelled";

export interface WorkoutSessionDraftState {
  exercises: SessionExercise[];
}

export interface WorkoutSessionRow {
  id: string;
  user_id: string;
  plan_day_id: string | null;
  plan_day_name: string;
  status: WorkoutSessionStatus;
  started_at: string;
  finished_at: string | null;
  duration_seconds: number | null;
  rest_timer_enabled: boolean;
  rest_seconds: number;
  draft_state: WorkoutSessionDraftState;
  total_sets: number | null;
  total_volume_kg: number | null;
  workout_date: string;
  created_at: string;
  updated_at: string;
}

export interface WorkoutSessionHistoryItem {
  id: string;
  planDayId: string | null;
  planDayName: string;
  startedAt: string;
  finishedAt: string;
  durationSeconds: number;
  totalSets: number;
  totalVolumeKg: number;
  workoutDate: string;
  exerciseNames: string[];
}

export interface WorkoutSessionDetail extends WorkoutSummaryData {
  id: string;
  workoutDate: string;
  durationSeconds: number;
}

type DbWorkoutSessionRow = {
  id: string;
  user_id: string;
  plan_day_id: string | null;
  plan_day_name: string;
  status: string;
  started_at: string;
  finished_at: string | null;
  duration_seconds: number | null;
  rest_timer_enabled: boolean;
  rest_seconds: number;
  draft_state: unknown;
  total_sets: number | null;
  total_volume_kg: number | null;
  workout_date: string;
  created_at: string;
  updated_at: string;
};

export function parseWorkoutSessionRow(row: DbWorkoutSessionRow): WorkoutSessionRow {
  const draft = row.draft_state as WorkoutSessionDraftState | null;
  return {
    ...row,
    status: row.status as WorkoutSessionStatus,
    draft_state: {
      exercises: draft?.exercises ?? [],
    },
  };
}

export function rowToActiveSession(row: DbWorkoutSessionRow): ActiveWorkoutSession {
  const parsed = parseWorkoutSessionRow(row);
  return {
    id: parsed.id,
    planDayId: parsed.plan_day_id,
    planDayName: parsed.plan_day_name,
    startedAt: parsed.started_at,
    restTimerEnabled: parsed.rest_timer_enabled,
    restSeconds: parsed.rest_seconds,
    exercises: parsed.draft_state.exercises,
  };
}

export function rowToHistoryItem(row: DbWorkoutSessionRow): WorkoutSessionHistoryItem | null {
  const parsed = parseWorkoutSessionRow(row);
  if (
    parsed.status !== "completed" ||
    !parsed.finished_at ||
    parsed.duration_seconds == null
  ) {
    return null;
  }

  const exercises = parsed.draft_state.exercises;
  const logged = exercises.filter((e) => e.sets.length > 0);

  return {
    id: parsed.id,
    planDayId: parsed.plan_day_id,
    planDayName: parsed.plan_day_name,
    startedAt: parsed.started_at,
    finishedAt: parsed.finished_at,
    durationSeconds: parsed.duration_seconds,
    totalSets: parsed.total_sets ?? 0,
    totalVolumeKg: Number(parsed.total_volume_kg ?? 0),
    workoutDate: parsed.workout_date,
    exerciseNames: logged.map((e) => e.name),
  };
}

export function rowToSessionDetail(row: DbWorkoutSessionRow): WorkoutSessionDetail | null {
  const parsed = parseWorkoutSessionRow(row);
  if (
    parsed.status !== "completed" ||
    !parsed.finished_at ||
    parsed.duration_seconds == null
  ) {
    return null;
  }

  const summary = buildWorkoutSummary(
    parsed.plan_day_name,
    parsed.started_at,
    parsed.draft_state.exercises,
    parsed.finished_at
  );

  return {
    id: parsed.id,
    workoutDate: parsed.workout_date,
    durationSeconds: parsed.duration_seconds,
    ...summary,
  };
}

export function activeSessionToDraft(session: ActiveWorkoutSession): WorkoutSessionDraftState {
  return { exercises: session.exercises };
}

function mergeOneExercise(
  local: SessionExercise | undefined,
  remote: SessionExercise
): SessionExercise {
  if (!local) return remote;

  const sets =
    local.sets.length >= remote.sets.length ? local.sets : remote.sets;

  return {
    ...remote,
    name: remote.name || local.name,
    category: remote.category || local.category,
    exerciseType: remote.exerciseType ?? local.exerciseType,
    notes: remote.notes ?? local.notes,
    completed: local.completed || remote.completed,
    sets,
  };
}

/** Prefer whichever copy has more logged sets per exercise. */
export function mergeSessionExercises(
  local: SessionExercise[],
  remoteExercises: SessionExercise[]
): SessionExercise[] {
  const localById = new Map(local.map((e) => [e.exerciseId, e]));
  const merged: SessionExercise[] = [];
  const seen = new Set<string>();

  for (const remote of remoteExercises) {
    seen.add(remote.exerciseId);
    merged.push(mergeOneExercise(localById.get(remote.exerciseId), remote));
  }

  for (const localEx of local) {
    if (!seen.has(localEx.exerciseId)) {
      merged.push(localEx);
    }
  }

  return merged;
}
