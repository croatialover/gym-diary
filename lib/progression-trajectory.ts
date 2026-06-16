import { PERCENT_INCREMENT } from "@/lib/calculations";
import { formatLoadLabel, formatTargetPrescription } from "@/lib/load-display";
import type { ExerciseType } from "@/lib/exercise-types";
import { parseExerciseType } from "@/lib/exercise-types";
import type { ExerciseProgressTrajectory, ProgressPhase } from "@/lib/types";
import type { WeightUnit } from "@/lib/weight-units";
import { getProgressionProfile, type ProgressionProfile } from "@/lib/exercise-progression";

export interface SetSample {
  weight: number;
  reps: number;
}

export interface SessionSample {
  date: string;
  sets: SetSample[];
}

interface SessionHeavyStats {
  workingWeight: number;
  topSetReps: number;
  heavySets: number;
}

interface TrajectoryOptions {
  exerciseType?: ExerciseType;
}

function topWorkingSet(sets: SetSample[], exerciseType: ExerciseType): SetSample {
  return sets.reduce((best, set) => {
    if (set.weight > best.weight) return set;
    if (set.weight === best.weight && set.reps > best.reps) return set;
    return best;
  });
}

function bumpLoad(weight: number, profile: ProgressionProfile): number {
  if (weight <= 0) {
    return profile.fixedIncrementKg;
  }
  const fixed = weight + profile.fixedIncrementKg;
  const percent = Math.round(weight * (1 + PERCENT_INCREMENT) * 10) / 10;
  return Math.max(fixed, percent);
}

function analyzeSessionHeavySets(
  sets: SetSample[],
  exerciseType: ExerciseType
): SessionHeavyStats | null {
  if (sets.length === 0) return null;

  const workingWeight = topWorkingSet(sets, exerciseType).weight;
  const heavySets = sets.filter((set) => set.weight === workingWeight);
  const top = topWorkingSet(heavySets.length > 0 ? heavySets : sets, exerciseType);

  return {
    workingWeight,
    topSetReps: top.reps,
    heavySets: heavySets.length,
  };
}

function inferWorkingSetCount(
  heavySetCounts: number[],
  profile: ProgressionProfile
): number {
  const valid = heavySetCounts.filter((count) => count > 0);
  if (valid.length === 0) return profile.defaultSets;

  const sorted = [...valid].sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length / 2)];

  if (median <= 2) return profile.defaultSets;
  return Math.min(profile.maxSets, Math.max(profile.defaultSets, median));
}

function loadProgressMessage(
  exerciseType: ExerciseType,
  fromWeight: number,
  toWeight: number,
  unit: WeightUnit = "kg"
): string {
  if (exerciseType === "calisthenic") {
    if (fromWeight <= 0) {
      return `add ${formatLoadLabel(toWeight, exerciseType, unit)}`;
    }
    return `move added weight to ${formatLoadLabel(toWeight, exerciseType, unit)}`;
  }
  return `add weight to ${formatLoadLabel(toWeight, exerciseType, unit)}`;
}

/** Isolation/calisthenic: offer load bump once you're in the high-rep band. */
function offersLoadAlternative(
  exerciseType: ExerciseType,
  phase: ProgressPhase,
  topSetReps: number,
  repRangeMax: number
): boolean {
  if (exerciseType !== "isolation" && exerciseType !== "calisthenic") {
    return false;
  }
  if (phase === "confirm") return true;
  if (phase === "build_reps") {
    if (exerciseType === "calisthenic") {
      return topSetReps >= repRangeMax - 1;
    }
    return topSetReps >= 12;
  }
  return false;
}

function loadBumpVerb(exerciseType: ExerciseType): string {
  return exerciseType === "calisthenic" ? "add load" : "add weight";
}

function repOrLoadShortLabel(
  exerciseType: ExerciseType,
  repTarget: number,
  atRepMax: boolean,
  offerLoad: boolean,
  confirmAgain = false
): string {
  if (!offerLoad) {
    return atRepMax ? `Hit ${repTarget} reps` : `Build to ${repTarget} reps`;
  }
  const bump = loadBumpVerb(exerciseType);
  if (confirmAgain) {
    return `Hit ${repTarget} again or ${bump}`;
  }
  return `Hit ${repTarget} or ${bump}`;
}

function buildRepOrLoadNextAction(
  exerciseType: ExerciseType,
  phase: ProgressPhase,
  loadLabel: string,
  nextRep: number,
  repRangeMax: number,
  topSetReps: number,
  workingWeight: number,
  milestoneWeight: number,
  unit: WeightUnit
): string {
  const offerLoad = offersLoadAlternative(exerciseType, phase, topSetReps, repRangeMax);

  if (phase === "confirm" && offerLoad) {
    return `Hit ${repRangeMax} reps again at ${loadLabel} or ${loadProgressMessage(
      exerciseType,
      workingWeight,
      milestoneWeight,
      unit
    )} — one more strong session at this load also unlocks progression.`;
  }

  if (phase === "build_reps" && offerLoad) {
    return `Stay at ${loadLabel} — hit ${nextRep} reps or ${loadProgressMessage(
      exerciseType,
      workingWeight,
      milestoneWeight,
      unit
    )} (currently ${topSetReps} on your best set).`;
  }

  if (phase === "confirm") {
    return `Hit ${repRangeMax} reps again at ${loadLabel} — one more strong session, then progress load.`;
  }

  return `Stay at ${loadLabel} — push toward ${repRangeMax} reps (currently ${topSetReps} on your best set).`;
}

function buildTrajectory(
  phase: ProgressPhase,
  fields: Omit<ExerciseProgressTrajectory, "phase">
): ExerciseProgressTrajectory {
  return { phase, ...fields };
}

/**
 * Double progression by exercise type:
 * - Compound: 5–8 reps, +5 kg after two strong sessions
 * - Isolation: 10–15 reps, +2.5 kg after two strong sessions
 * - Calisthenic: 8–12 reps, optional added weight (0 = bodyweight)
 */
export function calculateProgressTrajectory(
  sessions: SessionSample[],
  options?: TrajectoryOptions
): ExerciseProgressTrajectory | null {
  if (sessions.length === 0) return null;

  const exerciseType = options?.exerciseType ?? "compound";
  const profile = getProgressionProfile(exerciseType);
  const { repMin, repMax, confirmSessions, defaultSets } = profile;

  const sorted = [...sessions].sort((a, b) => b.date.localeCompare(a.date));
  const latestStats = analyzeSessionHeavySets(sorted[0].sets, exerciseType);
  if (!latestStats) return null;

  const { workingWeight, topSetReps, heavySets } = latestStats;
  const milestoneWeight = bumpLoad(workingWeight, profile);

  const atSameLoad = sorted
    .map((session) => ({
      date: session.date,
      stats: analyzeSessionHeavySets(session.sets, exerciseType),
    }))
    .filter(
      (entry): entry is { date: string; stats: SessionHeavyStats } =>
        entry.stats != null && entry.stats.workingWeight === workingWeight
    )
    .sort((a, b) => b.date.localeCompare(a.date));

  const suggestedSets = inferWorkingSetCount(
    atSameLoad.map((entry) => entry.stats.heavySets),
    profile
  );
  const sessionsAtLoad = atSameLoad.length;
  const strongSessions = atSameLoad.filter(
    (entry) => entry.stats.topSetReps >= repMax
  ).length;

  const base = {
    exerciseType,
    repRangeMin: repMin,
    repRangeMax: repMax,
    workingWeight,
    topSetReps,
    heavySets,
    sessionsAtWeight: sessionsAtLoad,
    milestoneWeight,
    targetWeight: workingWeight,
    targetReps: topSetReps,
  };

  const loadLabel = formatLoadLabel(workingWeight, exerciseType);

  if (strongSessions >= confirmSessions) {
    const nextLoad = milestoneWeight;
    return buildTrajectory("progress_weight", {
      ...base,
      suggestedWeight: nextLoad,
      suggestedReps: repMin,
      suggestedSets: defaultSets,
      nextAction: `You hit ${repMax} reps twice at ${loadLabel} — ${loadProgressMessage(exerciseType, workingWeight, nextLoad)} and work back toward ${repMax} reps.`,
      shortLabel: exerciseType === "calisthenic" ? "Add load" : "Add weight",
      readyToProgress: true,
      targetWeight: nextLoad,
      targetReps: repMin,
    });
  }

  if (topSetReps >= repMax && strongSessions === 1) {
    const offerLoad = offersLoadAlternative(
      exerciseType,
      "confirm",
      topSetReps,
      repMax
    );
    return buildTrajectory("confirm", {
      ...base,
      suggestedWeight: workingWeight,
      suggestedReps: repMax,
      suggestedSets,
      nextAction: buildRepOrLoadNextAction(
        exerciseType,
        "confirm",
        loadLabel,
        repMax,
        repMax,
        topSetReps,
        workingWeight,
        milestoneWeight,
        "kg"
      ),
      shortLabel: repOrLoadShortLabel(
        exerciseType,
        repMax,
        true,
        offerLoad,
        true
      ),
      readyToProgress: false,
      targetReps: repMax,
    });
  }

  if (heavySets < 2 && sessionsAtLoad <= 1) {
    const nextRep = Math.min(repMax, Math.max(repMin, topSetReps + 1));

    return buildTrajectory("establish", {
      ...base,
      suggestedWeight: workingWeight,
      suggestedReps: nextRep,
      suggestedSets: defaultSets,
      nextAction:
        exerciseType === "calisthenic"
          ? `Work ${loadLabel} in the ${repMin}–${repMax} rep range. Leave added weight blank for bodyweight only.`
          : `Work ${formatLoadLabel(workingWeight, exerciseType)} in the ${repMin}–${repMax} rep range.`,
      shortLabel: "Find your rhythm",
      readyToProgress: false,
      targetReps: nextRep,
    });
  }

  const nextRep =
    topSetReps >= repMax ? repMax : Math.min(repMax, topSetReps + 1);
  const offerLoad = offersLoadAlternative(
    exerciseType,
    "build_reps",
    topSetReps,
    repMax
  );

  return buildTrajectory("build_reps", {
    ...base,
    suggestedWeight: workingWeight,
    suggestedReps: nextRep,
    suggestedSets,
    nextAction: buildRepOrLoadNextAction(
      exerciseType,
      "build_reps",
      loadLabel,
      nextRep,
      repMax,
      topSetReps,
      workingWeight,
      milestoneWeight,
      "kg"
    ),
    shortLabel: repOrLoadShortLabel(
      exerciseType,
      nextRep,
      nextRep >= repMax,
      offerLoad
    ),
    readyToProgress: false,
    targetReps: nextRep,
  });
}

export { formatTargetPrescription } from "@/lib/load-display";

export function progressPhaseStyles(phase: ProgressPhase): {
  badge: string;
  card: string;
} {
  switch (phase) {
    case "progress_weight":
      return {
        badge: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
        card: "border-emerald-500/30 bg-emerald-500/5",
      };
    case "confirm":
      return {
        badge: "bg-amber-500/15 text-amber-800 dark:text-amber-400",
        card: "border-amber-500/25 bg-amber-500/5",
      };
    case "establish":
      return {
        badge: "bg-sky-500/15 text-sky-800 dark:text-sky-400",
        card: "border-sky-500/25 bg-sky-500/5",
      };
    case "build_reps":
    default:
      return {
        badge: "bg-primary/10 text-primary",
        card: "bg-muted/20",
      };
  }
}

export function resolveExerciseType(value: unknown): ExerciseType {
  return parseExerciseType(value) ?? "compound";
}

/** Unit-aware coaching copy from trajectory numbers (ignores stored nextAction). */
export function formatTrajectoryNextAction(
  trajectory: ExerciseProgressTrajectory,
  unit: WeightUnit = "kg"
): string {
  const {
    exerciseType,
    phase,
    workingWeight,
    milestoneWeight,
    repRangeMin,
    repRangeMax,
    topSetReps,
  } = trajectory;
  const loadLabel = formatLoadLabel(workingWeight, exerciseType, unit);

  switch (phase) {
    case "progress_weight":
      return `You hit ${repRangeMax} reps twice at ${loadLabel} — ${loadProgressMessage(
        exerciseType,
        workingWeight,
        milestoneWeight,
        unit
      )} and work back toward ${repRangeMax} reps.`;
    case "confirm":
      return buildRepOrLoadNextAction(
        exerciseType,
        "confirm",
        loadLabel,
        repRangeMax,
        repRangeMax,
        topSetReps,
        workingWeight,
        milestoneWeight,
        unit
      );
    case "establish":
      return exerciseType === "calisthenic"
        ? `Work ${loadLabel} in the ${repRangeMin}–${repRangeMax} rep range. Leave added weight blank for bodyweight only.`
        : `Work ${formatLoadLabel(workingWeight, exerciseType, unit)} in the ${repRangeMin}–${repRangeMax} rep range.`;
    case "build_reps":
    default:
      return buildRepOrLoadNextAction(
        exerciseType,
        "build_reps",
        loadLabel,
        trajectory.suggestedReps,
        repRangeMax,
        topSetReps,
        workingWeight,
        milestoneWeight,
        unit
      );
  }
}
