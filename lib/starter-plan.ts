import type { ExerciseType } from "@/lib/exercise-types";

export interface StarterExerciseDef {
  name: string;
  category: string;
  exercise_type: ExerciseType;
  /** Index into DEFAULT_DAYS (0 = Push, 1 = Pull, 2 = Legs) */
  dayIndex: number;
  sortOrder: number;
}

/** Classic PPL starters — created with the user's first plan only. */
export const STARTER_EXERCISES: StarterExerciseDef[] = [
  {
    name: "Bench Press",
    category: "Push",
    exercise_type: "compound",
    dayIndex: 0,
    sortOrder: 0,
  },
  {
    name: "Overhead Press",
    category: "Push",
    exercise_type: "compound",
    dayIndex: 0,
    sortOrder: 1,
  },
  {
    name: "Lateral Raise",
    category: "Shoulders",
    exercise_type: "isolation",
    dayIndex: 0,
    sortOrder: 2,
  },
  {
    name: "Barbell Row",
    category: "Pull",
    exercise_type: "compound",
    dayIndex: 1,
    sortOrder: 0,
  },
  {
    name: "Pull-ups",
    category: "Pull",
    exercise_type: "calisthenic",
    dayIndex: 1,
    sortOrder: 1,
  },
  {
    name: "Cable Curl",
    category: "Arms",
    exercise_type: "isolation",
    dayIndex: 1,
    sortOrder: 2,
  },
  {
    name: "Barbell Squat",
    category: "Legs",
    exercise_type: "compound",
    dayIndex: 2,
    sortOrder: 0,
  },
  {
    name: "Romanian Deadlift",
    category: "Legs",
    exercise_type: "compound",
    dayIndex: 2,
    sortOrder: 1,
  },
];
