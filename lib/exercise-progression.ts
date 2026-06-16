import type { ExerciseType } from "@/lib/exercise-types";

export interface ProgressionProfile {
  repMin: number;
  repMax: number;
  fixedIncrementKg: number;
  defaultSets: number;
  maxSets: number;
  confirmSessions: number;
}

/** Rep ranges and load steps tuned per movement type. */
export const PROGRESSION_BY_TYPE: Record<ExerciseType, ProgressionProfile> = {
  compound: {
    repMin: 5,
    repMax: 8,
    fixedIncrementKg: 5,
    defaultSets: 3,
    maxSets: 5,
    confirmSessions: 2,
  },
  isolation: {
    repMin: 10,
    repMax: 15,
    fixedIncrementKg: 2.5,
    defaultSets: 3,
    maxSets: 4,
    confirmSessions: 2,
  },
  calisthenic: {
    repMin: 8,
    repMax: 12,
    fixedIncrementKg: 2.5,
    defaultSets: 3,
    maxSets: 5,
    confirmSessions: 2,
  },
};

export function getProgressionProfile(exerciseType: ExerciseType): ProgressionProfile {
  return PROGRESSION_BY_TYPE[exerciseType];
}
