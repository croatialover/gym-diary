import type { ExerciseType } from "@/lib/exercise-types";

export interface Exercise {
  id: string;
  user_id: string;
  name: string;
  category: string;
  exercise_type: ExerciseType;
  notes?: string | null;
  created_at: string;
}

export interface WorkoutLog {
  id: string;
  user_id: string;
  exercise_id: string;
  weight: number;
  reps: number;
  sets: number;
  date: string;
  estimated_1rm: number;
  created_at: string;
}

export interface WorkoutLogWithExercise extends WorkoutLog {
  exercises: Pick<Exercise, "name" | "category" | "exercise_type"> | null;
}

export interface Profile {
  id: string;
  updated_at: string;
  display_name: string;
  guidance_completed?: string[];
  weight_unit?: "kg" | "lb";
}

export interface ExerciseMaximum {
  exerciseId: string;
  exerciseName: string;
  category: string;
  exerciseType?: ExerciseType;
  maxWeight: number;
  maxEstimated1rm: number;
  lastLogDate: string;
}

export type ProgressPhase =
  | "establish"
  | "build_reps"
  | "confirm"
  | "progress_weight";

/** Session-level progression guidance from recent training history. */
export interface ExerciseProgressTrajectory {
  phase: ProgressPhase;
  exerciseType: ExerciseType;
  suggestedWeight: number;
  suggestedReps: number;
  suggestedSets: number;
  repRangeMin: number;
  repRangeMax: number;
  nextAction: string;
  shortLabel: string;
  workingWeight: number;
  heavySets: number;
  sessionsAtWeight: number;
  milestoneWeight: number;
  readyToProgress: boolean;
  targetWeight: number;
  targetReps: number;
  /** Best-set reps at working weight from latest session (for display copy). */
  topSetReps: number;
}

/** All-time PR and most recent session top set for an exercise. */
export interface ExerciseMaxStats {
  exerciseType: ExerciseType;
  currentMaxWeight: number;
  currentMaxReps: number;
  lastWeight: number | null;
  lastReps: number | null;
  lastSets: number | null;
  trajectory: ExerciseProgressTrajectory | null;
}

export type ExerciseMaxMap = Record<string, ExerciseMaxStats>;

export interface NextWorkoutTarget {
  exerciseId: string;
  exerciseName: string;
  category: string;
  lastWeight: number;
  lastReps: number;
  lastSets: number;
  targetWeight: number;
  targetReps: number;
  readyToProgress: boolean;
  lastLogDate: string;
  trajectory: ExerciseProgressTrajectory;
}

export interface DashboardStats {
  exerciseCount: number;
  sessionsThisWeek: number;
  totalVolumeThisWeek: number;
}

export interface Insight {
  id: string;
  type: "overload" | "info";
  message: string;
}
