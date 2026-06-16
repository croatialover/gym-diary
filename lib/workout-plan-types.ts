import type { Exercise } from "@/lib/types";

export interface TrainingPlan {
  id: string;
  user_id: string;
  name: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface PlanDay {
  id: string;
  plan_id: string;
  name: string;
  focus_muscles: string;
  sort_order: number;
  created_at: string;
}

export interface PlanDayExercise {
  id: string;
  plan_day_id: string;
  exercise_id: string;
  sort_order: number;
  created_at: string;
  exercises: Pick<Exercise, "id" | "name" | "category" | "exercise_type"> | null;
}

export interface PlanDayWithExercises extends PlanDay {
  plan_day_exercises: PlanDayExercise[];
}

export interface TrainingPlanFull extends TrainingPlan {
  plan_days: PlanDayWithExercises[];
}

/** Drag-and-drop payload when moving from stockpile to a day */
export type StockpileDragData = {
  type: "stockpile";
  exerciseId: string;
  exerciseName: string;
  category: string;
};

/** Drag-and-drop payload when reordering within a day */
export type PlanExerciseDragData = {
  type: "plan-exercise";
  planDayExerciseId: string;
  exerciseId: string;
  planDayId: string;
};

export type DragItemData = StockpileDragData | PlanExerciseDragData;
