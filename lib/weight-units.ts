import { formatWeight } from "@/lib/calculations";
import type { ExerciseType } from "@/lib/exercise-types";

export type WeightUnit = "kg" | "lb";

export const WEIGHT_UNIT_STORAGE_KEY = "gym-diary-weight-unit";

/** 1 kg in pounds (exact conversion for display/input). */
export const KG_TO_LB = 2.2046226218;

export function isWeightUnit(value: string): value is WeightUnit {
  return value === "kg" || value === "lb";
}

export function loadWeightUnitPreference(): WeightUnit {
  if (typeof window === "undefined") return "kg";
  try {
    const stored = localStorage.getItem(WEIGHT_UNIT_STORAGE_KEY);
    return stored && isWeightUnit(stored) ? stored : "kg";
  } catch {
    return "kg";
  }
}

export function saveWeightUnitPreference(unit: WeightUnit): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(WEIGHT_UNIT_STORAGE_KEY, unit);
  } catch {
    /* ignore */
  }
}

/** Stored kg → value shown in the active unit. */
export function toDisplayWeight(kg: number, unit: WeightUnit): number {
  if (unit === "lb") return Math.round(kg * KG_TO_LB * 10) / 10;
  return kg;
}

/** User input in active unit → kg for storage. */
export function fromDisplayWeight(value: number, unit: WeightUnit): number {
  if (unit === "lb") return Math.round((value / KG_TO_LB) * 100) / 100;
  return value;
}

export function weightUnitLabel(unit: WeightUnit): string {
  return unit;
}

export function formatLoadLabelWithUnit(
  weightKg: number,
  unit: WeightUnit,
  exerciseType: ExerciseType = "compound"
): string {
  if (weightKg <= 0) return "Bodyweight";

  const display = toDisplayWeight(weightKg, unit);
  const label = `${formatWeight(display)} ${unit}`;

  if (exerciseType === "calisthenic") {
    return `+${label} added`;
  }

  return label;
}

export function formatSetPrescriptionWithUnit(
  weightKg: number,
  reps: number,
  unit: WeightUnit,
  exerciseType: ExerciseType = "compound"
): string {
  return `${formatLoadLabelWithUnit(weightKg, unit, exerciseType)} × ${reps} reps`;
}

/** Format a display-unit value for the weight input field. */
export function formatWeightInputValue(value: number): string {
  return Number.isInteger(value) ? `${value}` : value.toFixed(1);
}
