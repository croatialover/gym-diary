export const EXERCISE_TYPES = ["compound", "isolation", "calisthenic"] as const;

export type ExerciseType = (typeof EXERCISE_TYPES)[number];

export const EXERCISE_TYPE_LABELS: Record<ExerciseType, string> = {
  compound: "Compound",
  isolation: "Isolation",
  calisthenic: "Calisthenic",
};

/** Short labels for narrow/mobile layouts */
export const EXERCISE_TYPE_SHORT_LABELS: Record<ExerciseType, string> = {
  compound: "Comp",
  isolation: "Iso",
  calisthenic: "Cali",
};

export function exerciseTypeBadgeClass(type: ExerciseType): string {
  switch (type) {
    case "compound":
      return "bg-blue-500/10 text-blue-700 dark:text-blue-400";
    case "isolation":
      return "bg-violet-500/10 text-violet-700 dark:text-violet-400";
    case "calisthenic":
      return "bg-teal-500/10 text-teal-700 dark:text-teal-400";
  }
}

export const EXERCISE_TYPE_OPTIONS = EXERCISE_TYPES.map((value) => ({
  value,
  label: EXERCISE_TYPE_LABELS[value],
}));

export function isExerciseType(value: string): value is ExerciseType {
  return EXERCISE_TYPES.includes(value as ExerciseType);
}

export function parseExerciseType(value: unknown): ExerciseType | null {
  if (typeof value !== "string") return null;
  return isExerciseType(value) ? value : null;
}
