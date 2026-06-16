"use client";

import { CheckCircle2, Circle, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ExerciseMetaBadges } from "@/components/exercises/exercise-badges";
import { ExerciseNotes } from "@/components/exercises/exercise-notes";
import { ExerciseMaxStatsDisplay } from "@/components/exercises/exercise-max-stats";
import { ExerciseHistoryLink } from "@/components/exercises/exercise-history-link";
import { ActiveSessionSetRow } from "@/components/workout/active-session-set-row";
import { useWeightUnit } from "@/components/providers/weight-unit-provider";
import { resolveExerciseNotes } from "@/lib/exercise-notes";
import { formatSetPrescription } from "@/lib/load-display";
import type { ExerciseType } from "@/lib/exercise-types";
import type { Exercise, ExerciseMaxMap } from "@/lib/types";
import type { SessionExercise } from "@/lib/workout-session";
import { cn } from "@/lib/utils";

interface ActiveSessionExerciseItemProps {
  exercise: SessionExercise;
  exercises: Exercise[];
  exerciseMaxMap: ExerciseMaxMap;
  isActive: boolean;
  canRemove: boolean;
  weight: string;
  reps: string;
  onSelect: () => void;
  onWeightChange: (value: string) => void;
  onRepsChange: (value: string) => void;
  onLogSet: () => void;
  onUpdateSet: (setIndex: number, weightKg: number, reps: number) => void;
  onDeleteSet: (setIndex: number) => void;
  onToggleComplete: () => void;
  onRemove: () => void;
}

function ExerciseActionIcons({
  completed,
  canRemove,
  showRemove,
  onToggleComplete,
  onRemove,
}: {
  completed: boolean;
  canRemove: boolean;
  showRemove: boolean;
  onToggleComplete: () => void;
  onRemove: () => void;
}) {
  return (
    <div className="flex shrink-0 items-center gap-0.5">
      <Button
        type="button"
        variant="ghost"
        size="icon-lg"
        className={cn(
          "shrink-0 transition-all duration-300",
          completed &&
            "bg-emerald-500/15 text-emerald-600 hover:bg-emerald-500/20 hover:text-emerald-700"
        )}
        aria-label={completed ? "Mark incomplete" : "Mark exercise done"}
        aria-pressed={completed}
        onClick={onToggleComplete}
      >
        {completed ? (
          <CheckCircle2 className="h-5 w-5 scale-110 transition-transform duration-300" />
        ) : (
          <Circle className="h-5 w-5 text-muted-foreground" />
        )}
      </Button>
      {canRemove && (
        <Button
          type="button"
          variant="ghost"
          size="icon-lg"
          disabled={!showRemove}
          className={cn(
            "shrink-0 text-destructive hover:bg-destructive/10 hover:text-destructive",
            !showRemove && "invisible pointer-events-none"
          )}
          aria-label="Remove from workout"
          aria-hidden={!showRemove}
          tabIndex={showRemove ? 0 : -1}
          onClick={onRemove}
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      )}
    </div>
  );
}

function WorkoutSetsList({
  sets,
  exerciseType,
  weightUnit,
  size = "sm",
  editable = false,
  onUpdateSet,
  onDeleteSet,
}: {
  sets: SessionExercise["sets"];
  exerciseType: ExerciseType;
  weightUnit: "kg" | "lb";
  size?: "sm" | "xs";
  editable?: boolean;
  onUpdateSet?: (setIndex: number, weightKg: number, reps: number) => void;
  onDeleteSet?: (setIndex: number) => void;
}) {
  if (sets.length === 0) return null;

  if (editable && onUpdateSet && onDeleteSet) {
    return (
      <ul className={size === "xs" ? "mt-1.5 space-y-1" : "space-y-1.5"}>
        {sets.map((set, index) => (
          <ActiveSessionSetRow
            key={`${set.loggedAt}-${index}`}
            setIndex={index}
            weight={set.weight}
            reps={set.reps}
            exerciseType={exerciseType}
            indexLabel={`Set ${index + 1}`}
            compact={size === "xs"}
            onUpdate={onUpdateSet}
            onDelete={onDeleteSet}
          />
        ))}
      </ul>
    );
  }

  return (
    <ul
      className={
        size === "xs"
          ? "mt-1.5 space-y-0.5 text-xs text-muted-foreground"
          : "space-y-1 text-sm text-muted-foreground"
      }
    >
      {sets.map((set, index) => (
        <li key={index} className="tabular-nums">
          Set {index + 1}:{" "}
          {formatSetPrescription(
            set.weight,
            set.reps,
            exerciseType as ExerciseType,
            weightUnit
          )}
        </li>
      ))}
    </ul>
  );
}

export function ActiveSessionExerciseItem({
  exercise,
  exercises,
  exerciseMaxMap,
  isActive,
  canRemove,
  weight,
  reps,
  onSelect,
  onWeightChange,
  onRepsChange,
  onLogSet,
  onUpdateSet,
  onDeleteSet,
  onToggleComplete,
  onRemove,
}: ActiveSessionExerciseItemProps) {
  const { unit: weightUnit } = useWeightUnit();
  const meta = exercises.find((e) => e.id === exercise.exerciseId);
  const exerciseType = meta?.exercise_type ?? exercise.exerciseType ?? "compound";
  const isCalisthenic = exerciseType === "calisthenic";
  const notes = resolveExerciseNotes(exercise, exercises);
  const showRemove = exercise.sets.length === 0;

  return (
    <div
      className={cn(
        "rounded-lg border transition-all duration-300 ease-out",
        exercise.completed &&
          "border-emerald-500/45 bg-emerald-500/[0.07] ring-1 ring-emerald-500/20",
        isActive &&
          !exercise.completed &&
          "border-primary bg-primary/5 ring-1 ring-primary",
        !isActive && !exercise.completed && "bg-muted/20"
      )}
    >
      <div className="flex items-start gap-2 px-3 py-2">
        <button
          type="button"
          onClick={onSelect}
          className="min-w-0 flex-1 cursor-pointer py-1 text-left"
        >
          <p
            className={cn(
              "font-medium leading-snug transition-colors duration-300",
              exercise.completed && "text-emerald-900 dark:text-emerald-100"
            )}
          >
            {exercise.name}
          </p>
          <ExerciseMetaBadges
            exerciseType={exerciseType}
            category={exercise.category}
            className="mt-1"
          />
          {!isActive && (
            <>
              {notes && <ExerciseNotes notes={notes} className="mt-1" />}
              {exercise.sets.length > 0 ? (
                <WorkoutSetsList
                  sets={exercise.sets}
                  exerciseType={exerciseType}
                  weightUnit={weightUnit}
                  size="xs"
                  editable
                  onUpdateSet={onUpdateSet}
                  onDeleteSet={onDeleteSet}
                />
              ) : (
                <p className="mt-1 text-xs text-muted-foreground">No sets yet</p>
              )}
            </>
          )}
        </button>
        <div className="flex shrink-0 items-center gap-0.5 self-start">
          <ExerciseHistoryLink
            exerciseId={exercise.exerciseId}
            name={exercise.name}
            category={exercise.category}
          />
          <ExerciseActionIcons
            completed={exercise.completed}
            canRemove={canRemove}
            showRemove={showRemove}
            onToggleComplete={onToggleComplete}
            onRemove={onRemove}
          />
        </div>
      </div>

      {isActive && (
        <div className="space-y-4 border-t border-primary/10 px-3 py-3">
          {notes && (
            <div className="rounded-md border border-amber-500/20 bg-amber-500/5 px-3 py-2">
              <ExerciseNotes notes={notes} variant="full" className="text-foreground/90" />
            </div>
          )}
          <ExerciseMaxStatsDisplay
            stats={exerciseMaxMap[exercise.exerciseId]}
            showProgress
          />

          {exercise.sets.length > 0 && (
            <div>
              <p className="mb-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                This workout
              </p>
              <WorkoutSetsList
                sets={exercise.sets}
                exerciseType={exerciseType}
                weightUnit={weightUnit}
                editable
                onUpdateSet={onUpdateSet}
                onDeleteSet={onDeleteSet}
              />
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor={`w-${exercise.exerciseId}`}>
                {isCalisthenic
                  ? `Added weight (${weightUnit}, optional)`
                  : `Weight (${weightUnit})`}
              </Label>
              <Input
                id={`w-${exercise.exerciseId}`}
                type="number"
                inputMode="decimal"
                step={weightUnit === "lb" ? "1" : "0.5"}
                min={isCalisthenic ? 0 : undefined}
                value={weight}
                onChange={(e) => onWeightChange(e.target.value)}
                placeholder={isCalisthenic ? "0 = bodyweight" : weightUnit === "lb" ? "135" : "60"}
                className="h-14 text-lg"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor={`r-${exercise.exerciseId}`}>Reps</Label>
              <Input
                id={`r-${exercise.exerciseId}`}
                type="number"
                inputMode="numeric"
                value={reps}
                onChange={(e) => onRepsChange(e.target.value)}
                placeholder="10"
                className="h-14 text-lg"
              />
            </div>
          </div>

          <Button size="lg" className="h-14 w-full text-lg font-bold" onClick={onLogSet}>
            Log set
          </Button>
        </div>
      )}
    </div>
  );
}
