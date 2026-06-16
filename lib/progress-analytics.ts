import { calculateEstimated1RM, formatWeight } from "@/lib/calculations";
import { startOfWeekISO } from "@/lib/dashboard-stats";
import type { ExerciseType } from "@/lib/exercise-types";
import type { WorkoutLogWithExercise } from "@/lib/types";
import { resolveExerciseType } from "@/lib/progression-trajectory";
import { KG_TO_LB, toDisplayWeight, type WeightUnit } from "@/lib/weight-units";
import type { SessionExercise } from "@/lib/workout-session";
import { parseWorkoutSessionRow } from "@/lib/workout-session-db";
import {
  latestSessionPerExercise,
  topSetFromSession,
} from "@/lib/workout-analytics";

const PROGRESS_WINDOW_DAYS = 28;

export type ProgressTrend = "up" | "down" | "flat" | "new";

export interface ExerciseProgressItem {
  exerciseId: string;
  exerciseName: string;
  exerciseType: ExerciseType;
  currentWeight: number;
  currentReps: number;
  priorWeight: number | null;
  priorReps: number | null;
  weightDelta: number | null;
  e1rmDelta: number | null;
  trend: ProgressTrend;
}

export interface WeeklyProgressPulse {
  exerciseCount: number;
  sessionsThisWeek: number;
  sessionsLastWeek: number;
  sessionsDelta: number;
  volumeThisWeek: number;
  volumeFourWeekAvg: number;
  volumeDeltaVsAvg: number;
  trendingUp: number;
  trendingDown: number;
  trendingNew: number;
  flat: number;
}

export interface WorkoutExerciseComparison {
  exerciseId: string;
  name: string;
  topWeight: number;
  topReps: number;
  priorTopWeight: number | null;
  priorTopReps: number | null;
  weightDelta: number | null;
  repsDelta: number | null;
  e1rmDelta: number | null;
  isNew: boolean;
}

export interface WorkoutSummaryComparison {
  priorFinishedAt: string;
  volumeDeltaKg: number;
  setsDelta: number;
  durationDeltaSeconds: number;
  exercises: WorkoutExerciseComparison[];
}

function daysAgoISO(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date.toISOString().split("T")[0];
}

function addDaysISO(isoDate: string, days: number): string {
  const date = new Date(`${isoDate}T12:00:00`);
  date.setDate(date.getDate() + days);
  return date.toISOString().split("T")[0];
}

function topSetFromLoggedSets(sets: { weight: number; reps: number }[]) {
  return sets.reduce(
    (best, set) => {
      if (set.weight > best.weight) return set;
      if (set.weight === best.weight && set.reps > best.reps) return set;
      return best;
    },
    sets[0] ?? { weight: 0, reps: 0 }
  );
}

function volumeFromLogs(logs: WorkoutLogWithExercise[]): number {
  return logs.reduce((sum, log) => sum + log.weight * log.reps, 0);
}

function trendFromDelta(delta: number | null): ProgressTrend {
  if (delta == null) return "new";
  if (delta > 0.05) return "up";
  if (delta < -0.05) return "down";
  return "flat";
}

function sessionDatesInRange(
  logs: WorkoutLogWithExercise[],
  startInclusive: string,
  endExclusive: string
): number {
  const dates = new Set(
    logs
      .filter((log) => log.date >= startInclusive && log.date < endExclusive)
      .map((log) => log.date)
  );
  return dates.size;
}

export function buildExerciseProgressItems(
  logs: WorkoutLogWithExercise[],
  options?: { exerciseIds?: Set<string>; limit?: number }
): ExerciseProgressItem[] {
  const cutoff = daysAgoISO(PROGRESS_WINDOW_DAYS);
  const baselineLogs = logs.filter((log) => log.date < cutoff);
  const currentSessions = latestSessionPerExercise(logs);
  const baselineSessions = latestSessionPerExercise(baselineLogs);
  const baselineByExercise = new Map(
    baselineSessions.map((session) => [session.exerciseId, session])
  );

  let items = currentSessions.map((session) => {
    const currentTop = topSetFromSession(session.sets);
    const priorSession = baselineByExercise.get(session.exerciseId);
    const priorTop = priorSession
      ? topSetFromSession(priorSession.sets)
      : null;

    const currentE1rm = calculateEstimated1RM(currentTop.weight, currentTop.reps);
    const priorE1rm = priorTop
      ? calculateEstimated1RM(priorTop.weight, priorTop.reps)
      : null;

    const weightDelta =
      priorTop != null ? currentTop.weight - priorTop.weight : null;
    const e1rmDelta = priorE1rm != null ? currentE1rm - priorE1rm : null;

    return {
      exerciseId: session.exerciseId,
      exerciseName: session.exerciseName,
      exerciseType: resolveExerciseType(session.sets[0]?.exercises?.exercise_type),
      currentWeight: currentTop.weight,
      currentReps: currentTop.reps,
      priorWeight: priorTop?.weight ?? null,
      priorReps: priorTop?.reps ?? null,
      weightDelta,
      e1rmDelta,
      trend: trendFromDelta(e1rmDelta ?? weightDelta),
    };
  });

  if (options?.exerciseIds) {
    items = items.filter((item) => options.exerciseIds!.has(item.exerciseId));
  }

  items.sort((a, b) => {
    const rank = (t: ProgressTrend) =>
      t === "up" ? 0 : t === "new" ? 1 : t === "flat" ? 2 : 3;
    const trendDiff = rank(a.trend) - rank(b.trend);
    if (trendDiff !== 0) return trendDiff;
    return (b.e1rmDelta ?? 0) - (a.e1rmDelta ?? 0);
  });

  return items.slice(0, options?.limit ?? 6);
}

export function buildWeeklyProgressPulse(
  logs: WorkoutLogWithExercise[],
  exerciseCount: number,
  exerciseProgress: ExerciseProgressItem[]
): WeeklyProgressPulse {
  const thisWeekStart = startOfWeekISO(new Date());
  const lastWeekStart = addDaysISO(thisWeekStart, -7);

  const sessionsThisWeek = sessionDatesInRange(logs, thisWeekStart, "9999-12-31");
  const sessionsLastWeek = sessionDatesInRange(logs, lastWeekStart, thisWeekStart);

  const volumeThisWeek = Math.round(
    volumeFromLogs(logs.filter((log) => log.date >= thisWeekStart))
  );

  const priorWeekVolumes: number[] = [];
  for (let week = 1; week <= 4; week += 1) {
    const start = addDaysISO(thisWeekStart, -7 * week);
    const end = addDaysISO(thisWeekStart, -7 * (week - 1));
    priorWeekVolumes.push(
      Math.round(volumeFromLogs(logs.filter((log) => log.date >= start && log.date < end)))
    );
  }

  const volumeFourWeekAvg = Math.round(
    priorWeekVolumes.reduce((sum, value) => sum + value, 0) /
      Math.max(priorWeekVolumes.length, 1)
  );

  return {
    exerciseCount,
    sessionsThisWeek,
    sessionsLastWeek,
    sessionsDelta: sessionsThisWeek - sessionsLastWeek,
    volumeThisWeek,
    volumeFourWeekAvg,
    volumeDeltaVsAvg: volumeThisWeek - volumeFourWeekAvg,
    trendingUp: exerciseProgress.filter((item) => item.trend === "up").length,
    trendingDown: exerciseProgress.filter((item) => item.trend === "down").length,
    trendingNew: exerciseProgress.filter((item) => item.trend === "new").length,
    flat: exerciseProgress.filter((item) => item.trend === "flat").length,
  };
}

export function buildPlanDayComparison(
  currentExercises: SessionExercise[],
  currentTotals: {
    totalSets: number;
    totalVolumeKg: number;
    durationSeconds: number;
  },
  priorSessionRow: unknown
): WorkoutSummaryComparison | undefined {
  if (!priorSessionRow) return undefined;

  const prior = parseWorkoutSessionRow(
    priorSessionRow as Parameters<typeof parseWorkoutSessionRow>[0]
  );
  if (prior.duration_seconds == null) return undefined;

  const loggedCurrent = currentExercises.filter((exercise) => exercise.sets.length > 0);
  const loggedPrior = prior.draft_state.exercises.filter(
    (exercise) => exercise.sets.length > 0
  );

  const priorById = new Map(loggedPrior.map((exercise) => [exercise.exerciseId, exercise]));
  const priorByName = new Map(loggedPrior.map((exercise) => [exercise.name.toLowerCase(), exercise]));

  const exercises: WorkoutExerciseComparison[] = loggedCurrent.map((exercise) => {
    const priorExercise =
      priorById.get(exercise.exerciseId) ??
      priorByName.get(exercise.name.toLowerCase()) ??
      null;

    const currentTop = topSetFromLoggedSets(exercise.sets);
    const priorTop = priorExercise ? topSetFromLoggedSets(priorExercise.sets) : null;

    const weightDelta =
      priorTop != null ? currentTop.weight - priorTop.weight : null;
    const repsDelta = priorTop != null ? currentTop.reps - priorTop.reps : null;
    const e1rmDelta =
      priorTop != null
        ? calculateEstimated1RM(currentTop.weight, currentTop.reps) -
          calculateEstimated1RM(priorTop.weight, priorTop.reps)
        : null;

    return {
      exerciseId: exercise.exerciseId,
      name: exercise.name,
      topWeight: currentTop.weight,
      topReps: currentTop.reps,
      priorTopWeight: priorTop?.weight ?? null,
      priorTopReps: priorTop?.reps ?? null,
      weightDelta,
      repsDelta,
      e1rmDelta,
      isNew: priorTop == null,
    };
  });

  let priorVolume = 0;
  let priorSets = 0;
  for (const exercise of loggedPrior) {
    for (const set of exercise.sets) {
      priorSets += 1;
      priorVolume += set.weight * set.reps;
    }
  }

  return {
    priorFinishedAt: prior.finished_at ?? prior.started_at,
    volumeDeltaKg: Math.round(currentTotals.totalVolumeKg - priorVolume),
    setsDelta: currentTotals.totalSets - priorSets,
    durationDeltaSeconds: currentTotals.durationSeconds - prior.duration_seconds,
    exercises,
  };
}

export function formatExerciseDeltaLabel(
  item: ExerciseProgressItem,
  unit: WeightUnit = "kg"
): string {
  if (item.trend === "new") return "New lift";
  if (item.weightDelta != null && item.weightDelta !== 0) {
    const display =
      unit === "lb" ? item.weightDelta * KG_TO_LB : item.weightDelta;
    const sign = display > 0 ? "+" : "";
    return `${sign}${formatWeight(Math.abs(display))} ${unit} vs 4 wk`;
  }
  if (item.priorReps != null && item.currentReps !== item.priorReps) {
    const repsDelta = item.currentReps - item.priorReps;
    const sign = repsDelta > 0 ? "+" : "";
    return `${sign}${repsDelta} reps vs 4 wk`;
  }
  return "Flat vs 4 wk";
}

export function formatExerciseComparisonLabel(
  comparison: WorkoutExerciseComparison,
  unit: WeightUnit = "kg"
): string | null {
  if (comparison.isNew) return "New this day";
  if (comparison.weightDelta != null && comparison.weightDelta !== 0) {
    const display =
      unit === "lb" ? comparison.weightDelta * KG_TO_LB : comparison.weightDelta;
    const sign = display > 0 ? "+" : "";
    return `${sign}${formatWeight(Math.abs(display))} ${unit} vs last time`;
  }
  if (comparison.repsDelta != null && comparison.repsDelta !== 0) {
    const sign = comparison.repsDelta > 0 ? "+" : "";
    return `${sign}${comparison.repsDelta} reps vs last time`;
  }
  if (comparison.e1rmDelta != null && Math.abs(comparison.e1rmDelta) > 0.05) {
    const display =
      unit === "lb"
        ? toDisplayWeight(comparison.e1rmDelta, "lb")
        : comparison.e1rmDelta;
    const sign = display > 0 ? "+" : "";
    return `${sign}${formatWeight(Math.abs(display))} e1RM vs last time`;
  }
  return "Matched last time";
}

export function formatSignedDelta(
  value: number,
  unit: string,
  decimals = 0
): string {
  const sign = value > 0 ? "+" : "";
  const formatted =
    decimals > 0 ? value.toFixed(decimals) : Math.round(value).toLocaleString();
  return `${sign}${formatted}${unit ? ` ${unit}` : ""}`;
}
