import type { SessionExercise } from "@/lib/workout-session";
import type { ExerciseType } from "@/lib/exercise-types";
import type { WorkoutSummaryComparison } from "@/lib/progress-analytics";

export interface WorkoutSummarySet {
  weight: number;
  reps: number;
  logId?: string;
}

export interface WorkoutSummaryData {
  planDayName: string;
  startedAt: string;
  finishedAt: string;
  exercises: {
    exerciseId: string;
    name: string;
    exerciseType?: ExerciseType;
    sets: WorkoutSummarySet[];
  }[];
  totalSets: number;
  totalVolumeKg: number;
  comparison?: WorkoutSummaryComparison;
}

export function buildWorkoutSummary(
  planDayName: string,
  startedAt: string,
  exercises: SessionExercise[],
  finishedAt = new Date().toISOString()
): WorkoutSummaryData {
  const logged = exercises
    .map((exercise) => ({
      exerciseId: exercise.exerciseId,
      name: exercise.name,
      exerciseType: exercise.exerciseType,
      sets: exercise.sets.map(({ weight, reps }) => ({ weight, reps })),
    }))
    .filter((exercise) => exercise.sets.length > 0);

  let totalSets = 0;
  let totalVolumeKg = 0;

  for (const exercise of logged) {
    for (const set of exercise.sets) {
      totalSets += 1;
      totalVolumeKg += set.weight * set.reps;
    }
  }

  return {
    planDayName,
    startedAt,
    finishedAt,
    exercises: logged,
    totalSets,
    totalVolumeKg,
  };
}
