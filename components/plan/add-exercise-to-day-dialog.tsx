"use client";

import { addExerciseToDay } from "@/app/actions/plan";
import { PickOrCreateExerciseDialog } from "@/components/exercises/pick-or-create-exercise-dialog";
import type { Exercise } from "@/lib/types";

interface AddExerciseToDayDialogProps {
  planDayId: string;
  dayName: string;
  exercises: Exercise[];
  existingExerciseIds: string[];
  onAdded: (exercise: Exercise) => void;
  onExerciseCreated?: (exercise: Exercise) => void;
}

export function AddExerciseToDayDialog({
  planDayId,
  dayName,
  exercises,
  existingExerciseIds,
  onAdded,
  onExerciseCreated,
}: AddExerciseToDayDialogProps) {
  return (
    <PickOrCreateExerciseDialog
      title={`Add to ${dayName}`}
      description="Pick from your stockpile or create a new exercise here."
      exercises={exercises}
      excludedExerciseIds={existingExerciseIds}
      onExerciseCreated={onExerciseCreated}
      onSelect={async (exercise) => {
        const result = await addExerciseToDay(planDayId, exercise.id);
        if (result?.error) throw new Error(result.error);
        onAdded(exercise);
      }}
      triggerLabel="Add exercise"
      triggerVariant="secondary"
      triggerClassName="mt-2 h-10 w-full"
    />
  );
}
