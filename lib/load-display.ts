import { formatWeight } from "@/lib/calculations";
import type { ExerciseType } from "@/lib/exercise-types";
import {
  formatLoadLabelWithUnit,
  formatSetPrescriptionWithUnit,
  toDisplayWeight,
  type WeightUnit,
} from "@/lib/weight-units";

/** How load is shown (calisthenic: optional added weight; 0 = bodyweight). */
export function formatLoadLabel(
  weight: number,
  exerciseType: ExerciseType = "compound",
  unit: WeightUnit = "kg"
): string {
  return formatLoadLabelWithUnit(weight, unit, exerciseType);
}

export function formatSetPrescription(
  weight: number,
  reps: number,
  exerciseType: ExerciseType = "compound",
  unit: WeightUnit = "kg"
): string {
  return formatSetPrescriptionWithUnit(weight, reps, unit, exerciseType);
}

export function formatTargetPrescription(
  weight: number,
  reps: number,
  exerciseType: ExerciseType = "compound",
  unit: WeightUnit = "kg"
): string {
  return formatSetPrescription(weight, reps, exerciseType, unit);
}

export function formatHeaviestPrescription(
  weight: number,
  reps: number,
  exerciseType: ExerciseType = "compound",
  unit: WeightUnit = "kg"
): string {
  return formatSetPrescription(weight, reps, exerciseType, unit);
}

export function formatBestPrescription(
  weight: number,
  reps: number,
  exerciseType: ExerciseType = "compound",
  unit: WeightUnit = "kg"
): string {
  return formatHeaviestPrescription(weight, reps, exerciseType, unit);
}

export function formatBestWeightStat(
  weight: number,
  exerciseType: ExerciseType = "compound",
  unit: WeightUnit = "kg"
): string {
  return formatLoadLabel(weight, exerciseType, unit);
}

export function formatEstimated1rm(
  weightKg: number,
  unit: WeightUnit = "kg"
): string {
  if (weightKg <= 0) return "—";
  if (unit === "lb") {
    return `${formatWeight(toDisplayWeight(weightKg, "lb"))} lb e1RM`;
  }
  return `${formatWeight(weightKg)} kg e1RM`;
}
