/** Hypertrophy rep range — double progression. */
export const REP_RANGE_MIN = 8;
export const REP_RANGE_MAX = 12;

/** @deprecated Use REP_RANGE_MAX */
export const REP_GOAL = REP_RANGE_MAX;

/** Fixed weight increment (kg) when user hits rep goal. */
export const WEIGHT_INCREMENT = 2.5;

/** Percentage-based fallback increment. */
export const PERCENT_INCREMENT = 0.05;

/** Typical working sets to suggest (not copied from long sessions). */
export const DEFAULT_WORKING_SETS = 3;
export const MAX_WORKING_SETS = 5;

/** Strong sessions at the same load before a weight bump. */
export const CONFIRM_SESSIONS_AT_WEIGHT = 2;

/**
 * Epley formula: 1RM = w × (1 + r/30)
 * Returns 0 when weight is 0 (bodyweight) — no load-based e1RM.
 */
export function calculateEstimated1RM(weight: number, reps: number): number {
  if (weight <= 0 || reps <= 0) return 0;
  return Math.round(weight * (1 + reps / 30) * 10) / 10;
}

/**
 * Progressive overload: if last session met rep goal, bump weight by 2.5 kg
 * (or 5% if that yields a larger step on heavy lifts).
 */
export function calculateNextTarget(
  lastWeight: number,
  lastReps: number,
  repGoal: number = REP_GOAL
): { targetWeight: number; targetReps: number; readyToProgress: boolean } {
  const readyToProgress = lastReps >= repGoal;

  if (!readyToProgress) {
    return {
      targetWeight: lastWeight,
      targetReps: repGoal,
      readyToProgress: false,
    };
  }

  const fixedIncrement = lastWeight + WEIGHT_INCREMENT;
  const percentIncrement =
    Math.round(lastWeight * (1 + PERCENT_INCREMENT) * 10) / 10;
  const targetWeight = Math.max(fixedIncrement, percentIncrement);

  return {
    targetWeight,
    targetReps: repGoal,
    readyToProgress: true,
  };
}

export function formatWeight(weight: number): string {
  return Number.isInteger(weight) ? `${weight}` : weight.toFixed(1);
}

export function todayISO(): string {
  return new Date().toISOString().split("T")[0];
}
