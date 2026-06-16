import { calculateEstimated1RM } from "@/lib/calculations";
import {
  calculateProgressTrajectory,
  resolveExerciseType,
  type SessionSample,
} from "@/lib/progression-trajectory";
import type { ExerciseType } from "@/lib/exercise-types";
import type {
  ExerciseMaximum,
  ExerciseMaxStats,
  NextWorkoutTarget,
  WorkoutLogWithExercise,
} from "@/lib/types";
import type { PlanDayWithExercises, TrainingPlanFull } from "@/lib/workout-plan-types";

interface SessionGroup {
  exerciseId: string;
  exerciseName: string;
  category: string;
  date: string;
  sets: WorkoutLogWithExercise[];
}

function sessionKey(exerciseId: string, date: string) {
  return `${exerciseId}|${date}`;
}

function exerciseTypeFromLog(log: WorkoutLogWithExercise): ExerciseType {
  return resolveExerciseType(log.exercises?.exercise_type);
}

function updatePersonalBest(
  stats: ExerciseMaxStats,
  log: WorkoutLogWithExercise,
  exerciseType: ExerciseType
) {
  if (exerciseType === "calisthenic" && log.weight <= 0) {
    if (stats.currentMaxWeight <= 0 && log.reps > stats.currentMaxReps) {
      stats.currentMaxReps = log.reps;
    }
    return;
  }

  if (log.weight > stats.currentMaxWeight) {
    stats.currentMaxWeight = log.weight;
    stats.currentMaxReps = log.reps;
  } else if (
    log.weight === stats.currentMaxWeight &&
    log.reps > stats.currentMaxReps
  ) {
    stats.currentMaxReps = log.reps;
  }
}

/** Group per-set rows into exercise + date sessions. */
function groupSessions(logs: WorkoutLogWithExercise[]): SessionGroup[] {
  const map = new Map<string, SessionGroup>();

  for (const log of logs) {
    const key = sessionKey(log.exercise_id, log.date);
    const existing = map.get(key);
    if (existing) {
      existing.sets.push(log);
      continue;
    }
    map.set(key, {
      exerciseId: log.exercise_id,
      exerciseName: log.exercises?.name ?? "Unknown",
      category: log.exercises?.category ?? "",
      date: log.date,
      sets: [log],
    });
  }

  return Array.from(map.values());
}

/** Top working set = heaviest weight; tie-break by reps. */
export function topSetFromSession(sets: WorkoutLogWithExercise[]) {
  return sets.reduce((best, set) => {
    if (set.weight > best.weight) return set;
    if (set.weight === best.weight && set.reps > best.reps) return set;
    return best;
  });
}

/** Latest session per exercise (by date, then created_at). */
export function latestSessionPerExercise(
  logs: WorkoutLogWithExercise[]
): SessionGroup[] {
  const sessions = groupSessions(logs);
  const byExercise = new Map<string, SessionGroup>();

  for (const session of sessions) {
    const existing = byExercise.get(session.exerciseId);
    if (!existing || session.date > existing.date) {
      byExercise.set(session.exerciseId, session);
      continue;
    }
    if (session.date === existing.date) {
      const latestExisting = existing.sets.reduce((a, b) =>
        a.created_at > b.created_at ? a : b
      );
      const latestSession = session.sets.reduce((a, b) =>
        a.created_at > b.created_at ? a : b
      );
      if (latestSession.created_at > latestExisting.created_at) {
        byExercise.set(session.exerciseId, session);
      }
    }
  }

  return Array.from(byExercise.values());
}

/** Recent sessions for one exercise, newest first, sets in log order. */
export function recentSessionsForExercise(
  logs: WorkoutLogWithExercise[],
  exerciseId: string,
  limit = 6
): SessionSample[] {
  return groupSessions(logs.filter((log) => log.exercise_id === exerciseId))
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, limit)
    .map((session) => ({
      date: session.date,
      sets: [...session.sets]
        .sort((a, b) => a.created_at.localeCompare(b.created_at))
        .map((set) => ({ weight: set.weight, reps: set.reps })),
    }));
}

export function buildExerciseMaximums(
  logs: WorkoutLogWithExercise[],
  limit?: number
): ExerciseMaximum[] {
  const byExercise = new Map<string, ExerciseMaximum>();

  for (const log of logs) {
    const name = log.exercises?.name ?? "Unknown";
    const category = log.exercises?.category ?? "";
    const est1rm = calculateEstimated1RM(log.weight, log.reps);
    const existing = byExercise.get(log.exercise_id);

    if (!existing) {
      byExercise.set(log.exercise_id, {
        exerciseId: log.exercise_id,
        exerciseName: name,
        category,
        exerciseType: exerciseTypeFromLog(log),
        maxWeight: log.weight,
        maxEstimated1rm: est1rm,
        lastLogDate: log.date,
      });
      continue;
    }

    existing.exerciseType = exerciseTypeFromLog(log);

    if (log.weight > existing.maxWeight) existing.maxWeight = log.weight;
    if (est1rm > 0 && est1rm > existing.maxEstimated1rm) {
      existing.maxEstimated1rm = est1rm;
    }
    if (log.date > existing.lastLogDate) existing.lastLogDate = log.date;
  }

  return Array.from(byExercise.values())
    .sort((a, b) => b.maxEstimated1rm - a.maxEstimated1rm)
    .slice(0, limit ?? byExercise.size);
}

export function buildNextWorkoutTargets(
  logs: WorkoutLogWithExercise[],
  options?: {
    exerciseIds?: Set<string>;
    limit?: number;
  }
): NextWorkoutTarget[] {
  const latest = latestSessionPerExercise(logs);

  let targets = latest.flatMap((session) => {
    const top = topSetFromSession(session.sets);
    const exerciseType = exerciseTypeFromLog(session.sets[0]);
    const recent = recentSessionsForExercise(logs, session.exerciseId);
    const trajectory = calculateProgressTrajectory(recent, { exerciseType });
    if (!trajectory) return [];

    return [
      {
        exerciseId: session.exerciseId,
        exerciseName: session.exerciseName,
        category: session.category,
        lastWeight: top.weight,
        lastReps: top.reps,
        lastSets: session.sets.length,
        targetWeight: trajectory.targetWeight,
        targetReps: trajectory.targetReps,
        readyToProgress: trajectory.readyToProgress,
        lastLogDate: session.date,
        trajectory,
      },
    ];
  });

  if (options?.exerciseIds) {
    targets = targets.filter((t) => options.exerciseIds!.has(t.exerciseId));
  }

  const phaseOrder = {
    progress_weight: 0,
    confirm: 1,
    build_reps: 2,
    establish: 3,
  } as const;

  targets.sort((a, b) => {
    const phaseDiff =
      phaseOrder[a.trajectory.phase] - phaseOrder[b.trajectory.phase];
    if (phaseDiff !== 0) return phaseDiff;
    return a.exerciseName.localeCompare(b.exerciseName);
  });

  return targets.slice(0, options?.limit ?? targets.length);
}

export interface CompletedPlanDaySession {
  planDayId: string | null;
  planDayName: string;
  finishedAt: string;
}

/** Plan days that have exercises, in plan order (sort_order). */
export function orderedPlanDaysWithExercises(
  plan: TrainingPlanFull
): PlanDayWithExercises[] {
  return [...plan.plan_days]
    .filter((day) => day.plan_day_exercises.length > 0)
    .sort((a, b) => a.sort_order - b.sort_order);
}

function resolvePlanDayIndex(
  days: PlanDayWithExercises[],
  session: Pick<CompletedPlanDaySession, "planDayId" | "planDayName">
): number {
  if (session.planDayId) {
    const byId = days.findIndex((day) => day.id === session.planDayId);
    if (byId !== -1) return byId;
  }

  const normalized = session.planDayName.trim().toLowerCase();
  return days.findIndex((day) => day.name.trim().toLowerCase() === normalized);
}

function completedSessionsForPlan(
  plan: TrainingPlanFull,
  sessions: CompletedPlanDaySession[]
): CompletedPlanDaySession[] {
  const dayIds = new Set(plan.plan_days.map((day) => day.id));
  const dayNames = new Set(
    plan.plan_days.map((day) => day.name.trim().toLowerCase())
  );

  return sessions.filter(
    (session) =>
      (session.planDayId != null && dayIds.has(session.planDayId)) ||
      dayNames.has(session.planDayName.trim().toLowerCase())
  );
}

/**
 * Suggest the next plan day in rotation (first → last, then wrap).
 * Uses completed workout sessions — not exercise logs — so day names can be anything.
 */
export function suggestNextPlanDay(
  plan: TrainingPlanFull | null,
  completedSessions: CompletedPlanDaySession[] = []
): PlanDayWithExercises | null {
  if (!plan?.plan_days.length) return null;

  const days = orderedPlanDaysWithExercises(plan);
  if (days.length === 0) {
    return (
      [...plan.plan_days].sort((a, b) => a.sort_order - b.sort_order)[0] ?? null
    );
  }

  const relevantSessions = completedSessionsForPlan(plan, completedSessions);
  if (relevantSessions.length === 0) {
    return days[0];
  }

  const lastSession = [...relevantSessions].sort((a, b) =>
    b.finishedAt.localeCompare(a.finishedAt)
  )[0];

  const lastIndex = resolvePlanDayIndex(days, lastSession);
  if (lastIndex === -1) {
    return days[0];
  }

  return days[(lastIndex + 1) % days.length];
}

export function buildPlanDayTargets(
  plan: TrainingPlanFull | null,
  logs: WorkoutLogWithExercise[],
  completedSessions: CompletedPlanDaySession[] = []
): {
  suggestedDay: PlanDayWithExercises | null;
  targets: NextWorkoutTarget[];
  untrackedCount: number;
} {
  const suggestedDay = suggestNextPlanDay(plan, completedSessions);
  if (!suggestedDay) {
    return {
      suggestedDay: null,
      targets: buildNextWorkoutTargets(logs, { limit: 8 }),
      untrackedCount: 0,
    };
  }

  const exerciseIds = new Set(
    suggestedDay.plan_day_exercises.map((e) => e.exercise_id)
  );
  const targets = buildNextWorkoutTargets(logs, {
    exerciseIds,
  });
  const tracked = new Set(targets.map((t) => t.exerciseId));
  const untrackedCount = suggestedDay.plan_day_exercises.filter(
    (e) => !tracked.has(e.exercise_id)
  ).length;

  return { suggestedDay, targets, untrackedCount };
}

export function countRecentPRs(
  logs: WorkoutLogWithExercise[],
  withinDays = 7
): { exerciseName: string; estimated1rm: number }[] {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - withinDays);
  const cutoffStr = cutoff.toISOString().split("T")[0];

  const prs: { exerciseName: string; estimated1rm: number; date: string }[] = [];
  const historicalBest = new Map<string, number>();

  const sorted = [...logs].sort((a, b) => a.date.localeCompare(b.date));

  for (const log of sorted) {
    const est = calculateEstimated1RM(log.weight, log.reps);
    if (est <= 0) continue;

    const prev = historicalBest.get(log.exercise_id) ?? 0;

    if (est > prev && log.date >= cutoffStr) {
      prs.push({
        exerciseName: log.exercises?.name ?? "Unknown",
        estimated1rm: est,
        date: log.date,
      });
    }

    if (est > prev) historicalBest.set(log.exercise_id, est);
  }

  return prs.slice(-5).reverse();
}

/** Per-exercise all-time max weight and latest session top set. */
export function buildExerciseMaxMap(
  logs: WorkoutLogWithExercise[]
): Record<string, ExerciseMaxStats> {
  const map: Record<string, ExerciseMaxStats> = {};

  for (const log of logs) {
    const exerciseType = exerciseTypeFromLog(log);
    const existing = map[log.exercise_id];
    if (!existing) {
      map[log.exercise_id] = {
        exerciseType,
        currentMaxWeight: log.weight,
        currentMaxReps: log.reps,
        lastWeight: null,
        lastReps: null,
        lastSets: null,
        trajectory: null,
      };
      continue;
    }

    existing.exerciseType = exerciseType;
    updatePersonalBest(existing, log, exerciseType);
  }

  for (const session of latestSessionPerExercise(logs)) {
    const top = topSetFromSession(session.sets);
    const exerciseType = exerciseTypeFromLog(session.sets[0]);
    const recent = recentSessionsForExercise(logs, session.exerciseId);
    const trajectory = calculateProgressTrajectory(recent, { exerciseType });
    const existing = map[session.exerciseId];
    if (existing) {
      existing.lastWeight = top.weight;
      existing.lastReps = top.reps;
      existing.lastSets = session.sets.length;
      existing.exerciseType = exerciseType;
      existing.trajectory = trajectory;
    } else {
      map[session.exerciseId] = {
        exerciseType,
        currentMaxWeight: 0,
        currentMaxReps: 0,
        lastWeight: top.weight,
        lastReps: top.reps,
        lastSets: session.sets.length,
        trajectory,
      };
    }
  }

  return map;
}
