"use client";

import { useState } from "react";
import { formatWorkoutElapsed, getWorkoutElapsedMs } from "@/lib/workout-timer";
import { DeltaLabel, StaticDeltaLabel } from "@/components/dashboard/delta-label";
import { LazyScrollList } from "@/components/dashboard/lazy-scroll-list";
import { ExerciseHistoryLink } from "@/components/exercises/exercise-history-link";
import { ExerciseMetaBadges } from "@/components/exercises/exercise-badges";
import { PickOrCreateExerciseDialog } from "@/components/exercises/pick-or-create-exercise-dialog";
import { useWeightUnit } from "@/components/providers/weight-unit-provider";
import { formatVolume } from "@/lib/dashboard-stats";
import { formatSetPrescription } from "@/lib/load-display";
import { addWorkoutLogToSession } from "@/app/actions/workout-logs";
import {
  AddForgottenSetForm,
  AddForgottenSetTrigger,
} from "@/components/workout/add-forgotten-set-form";
import { WorkoutLogSetRow } from "@/components/workout/workout-log-set-row";
import { resolveExerciseType } from "@/lib/progression-trajectory";
import type { Exercise } from "@/lib/types";
import type { WorkoutSessionDetail } from "@/lib/workout-session-db";
import type { WorkoutSummaryData } from "@/lib/workout-summary";
import {
  formatExerciseComparisonLabel,
  type WorkoutExerciseComparison,
} from "@/lib/progress-analytics";

type SummarySource = WorkoutSummaryData | WorkoutSessionDetail;
type SummaryExercise = SummarySource["exercises"][number];

function getDurationMs(summary: SummarySource) {
  if ("durationSeconds" in summary && summary.durationSeconds != null) {
    return summary.durationSeconds * 1000;
  }
  return getWorkoutElapsedMs(summary.startedAt, summary.finishedAt);
}

function comparisonForExercise(
  comparison: WorkoutSummaryData["comparison"],
  exercise: { exerciseId?: string; name: string }
): WorkoutExerciseComparison | undefined {
  if (!comparison) return undefined;
  return comparison.exercises.find(
    (item) =>
      (exercise.exerciseId && item.exerciseId === exercise.exerciseId) ||
      item.name.toLowerCase() === exercise.name.toLowerCase()
  );
}

function StatTile({
  value,
  label,
  delta,
  deltaLabel,
  positiveIsGood = true,
}: {
  value: string;
  label: string;
  delta?: number | null;
  deltaLabel?: string;
  positiveIsGood?: boolean;
}) {
  return (
    <div className="rounded-lg border bg-muted/20 p-3 text-center">
      <p className="text-2xl font-bold tabular-nums">{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
      {deltaLabel && (
        <div className="mt-2 flex justify-center">
          {delta == null ? (
            <StaticDeltaLabel text={deltaLabel} tone="neutral" />
          ) : (
            <DeltaLabel
              value={delta}
              label={deltaLabel}
              positiveIsGood={positiveIsGood}
              variant="inline"
            />
          )}
        </div>
      )}
    </div>
  );
}

function SessionExerciseLog({
  exercise,
  comparison,
  editable,
  sessionId,
  onLogChanged,
}: {
  exercise: SummaryExercise;
  comparison: WorkoutSummaryData["comparison"];
  editable?: boolean;
  sessionId?: string;
  onLogChanged?: () => void;
}) {
  const { unit } = useWeightUnit();
  const exerciseType = resolveExerciseType(exercise.exerciseType);
  const exerciseComparison = comparisonForExercise(comparison, exercise);
  const deltaText = exerciseComparison
    ? formatExerciseComparisonLabel(exerciseComparison, unit)
    : null;
  const canEdit = editable && exercise.sets.some((set) => set.logId);
  const canAddSet = editable && sessionId && exercise.exerciseId;
  const [addingSet, setAddingSet] = useState(false);
  const [savingSet, setSavingSet] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  async function handleAddSet(weightKg: number, reps: number) {
    if (!sessionId || !exercise.exerciseId) return;
    setSavingSet(true);
    setAddError(null);
    const result = await addWorkoutLogToSession(sessionId, exercise.exerciseId, {
      weight: weightKg,
      reps,
    });
    setSavingSet(false);
    if (result.error) {
      setAddError(result.error);
      return;
    }
    setAddingSet(false);
    onLogChanged?.();
  }

  return (
    <div className="rounded-lg border bg-muted/10 px-3 py-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="font-medium leading-snug">{exercise.name}</p>
          <ExerciseMetaBadges exerciseType={exerciseType} className="mt-1" />
          {exerciseComparison?.priorTopWeight != null && (
            <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
              Last time:{" "}
              {formatSetPrescription(
                exerciseComparison.priorTopWeight,
                exerciseComparison.priorTopReps ?? 0,
                exerciseType,
                unit
              )}
            </p>
          )}
        </div>
        {exercise.exerciseId && (
          <ExerciseHistoryLink
            exerciseId={exercise.exerciseId}
            name={exercise.name}
            className="h-8 w-8"
          />
        )}
        {deltaText && (
          <div className="shrink-0">
            {exerciseComparison?.isNew ||
            (exerciseComparison?.weightDelta === 0 &&
              exerciseComparison?.repsDelta === 0) ? (
              <StaticDeltaLabel
                text={deltaText}
                tone={exerciseComparison?.isNew ? "new" : "neutral"}
              />
            ) : (
              <DeltaLabel
                value={
                  exerciseComparison?.weightDelta ??
                  exerciseComparison?.repsDelta ??
                  exerciseComparison?.e1rmDelta ??
                  null
                }
                label={deltaText}
                positiveIsGood
              />
            )}
          </div>
        )}
      </div>
      {canEdit ? (
        <ul className="mt-2 space-y-1.5">
          {exercise.sets.map((set, index) =>
            set.logId ? (
              <WorkoutLogSetRow
                key={set.logId}
                logId={set.logId}
                weight={set.weight}
                reps={set.reps}
                exerciseType={exerciseType}
                indexLabel={`Set ${index + 1}`}
                onChanged={() => onLogChanged?.()}
              />
            ) : (
              <li key={index} className="text-sm text-muted-foreground tabular-nums">
                Set {index + 1}:{" "}
                {formatSetPrescription(set.weight, set.reps, exerciseType, unit)}
              </li>
            )
          )}
        </ul>
      ) : (
        <ul className="mt-2 space-y-0.5 text-sm text-muted-foreground">
          {exercise.sets.map((set, index) => (
            <li key={set.logId ?? index} className="tabular-nums">
              Set {index + 1}: {formatSetPrescription(set.weight, set.reps, exerciseType, unit)}
            </li>
          ))}
        </ul>
      )}
      {canAddSet && (
        <div className="mt-2">
          {addingSet ? (
            <AddForgottenSetForm
              exerciseType={exerciseType}
              saving={savingSet}
              onSubmit={handleAddSet}
              onCancel={() => {
                setAddingSet(false);
                setAddError(null);
              }}
              className="rounded-lg border bg-muted/10 p-3"
            />
          ) : (
            <AddForgottenSetTrigger onClick={() => setAddingSet(true)} />
          )}
          {addError && <p className="mt-2 text-xs text-destructive">{addError}</p>}
        </div>
      )}
    </div>
  );
}

function AddForgottenExerciseSection({
  sessionId,
  exercises,
  onLogChanged,
}: {
  sessionId: string;
  exercises: Exercise[];
  onLogChanged: () => void;
}) {
  const [pickedExercise, setPickedExercise] = useState<Exercise | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);

  async function handleAddSet(weightKg: number, reps: number) {
    if (!pickedExercise) return;
    setSaving(true);
    setError(null);
    const result = await addWorkoutLogToSession(sessionId, pickedExercise.id, {
      weight: weightKg,
      reps,
    });
    setSaving(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    setPickedExercise(null);
    onLogChanged();
  }

  return (
    <div className="rounded-lg border border-dashed bg-muted/5 p-3">
      <p className="text-sm font-medium">Forgot an exercise?</p>
      <p className="mt-0.5 text-xs text-muted-foreground">
        Add a missing exercise and its sets to this workout.
      </p>
      {pickedExercise ? (
        <div className="mt-3 space-y-2">
          <p className="text-sm font-medium">{pickedExercise.name}</p>
          <ExerciseMetaBadges
            exerciseType={pickedExercise.exercise_type}
            category={pickedExercise.category}
          />
          <AddForgottenSetForm
            exerciseType={pickedExercise.exercise_type}
            saving={saving}
            onSubmit={handleAddSet}
            onCancel={() => {
              setPickedExercise(null);
              setError(null);
            }}
          />
          {error && <p className="text-xs text-destructive">{error}</p>}
        </div>
      ) : (
        <PickOrCreateExerciseDialog
          title="Add forgotten exercise"
          description="Pick from your stockpile or create a new exercise."
          exercises={exercises}
          excludedExerciseIds={[]}
          open={pickerOpen}
          onOpenChange={setPickerOpen}
          onExerciseCreated={(exercise) => setPickedExercise(exercise)}
          onSelect={async (exercise) => {
            setPickedExercise(exercise);
            setPickerOpen(false);
          }}
          triggerLabel="Add exercise"
          triggerVariant="outline"
          triggerClassName="mt-3 h-9 w-full"
        />
      )}
    </div>
  );
}

export function WorkoutSessionSummaryContent({
  summary,
  editable,
  sessionId,
  exercises = [],
  onLogChanged,
}: {
  summary: SummarySource;
  editable?: boolean;
  sessionId?: string;
  exercises?: Exercise[];
  onLogChanged?: () => void;
}) {
  const { unit } = useWeightUnit();
  const durationMs = getDurationMs(summary);
  const workoutDate =
    "workoutDate" in summary ? summary.workoutDate : summary.finishedAt.split("T")[0];
  const comparison =
    "comparison" in summary ? summary.comparison : undefined;

  return (
    <div className="space-y-4">
      {comparison && (
        <p className="rounded-lg border border-primary/15 bg-primary/[0.04] px-3 py-2 text-center text-xs text-muted-foreground">
          Compared to your last {summary.planDayName} on{" "}
          {new Date(comparison.priorFinishedAt).toLocaleDateString(undefined, {
            month: "short",
            day: "numeric",
          })}
        </p>
      )}

      <div className="grid grid-cols-3 gap-3">
        <StatTile
          value={formatWorkoutElapsed(durationMs)}
          label="Duration"
          delta={comparison?.durationDeltaSeconds ?? null}
          deltaLabel={
            comparison
              ? `${comparison.durationDeltaSeconds >= 0 ? "+" : ""}${Math.abs(comparison.durationDeltaSeconds)}s vs last`
              : undefined
          }
          positiveIsGood={false}
        />
        <StatTile
          value={summary.totalSets.toString()}
          label="Sets"
          delta={comparison?.setsDelta ?? null}
          deltaLabel={
            comparison
              ? `${comparison.setsDelta >= 0 ? "+" : ""}${comparison.setsDelta} vs last`
              : undefined
          }
        />
        <StatTile
          value={formatVolume(Math.round(summary.totalVolumeKg), unit)}
          label={`Volume (${unit})`}
          delta={comparison?.volumeDeltaKg ?? null}
          deltaLabel={
            comparison
              ? `${comparison.volumeDeltaKg >= 0 ? "+" : ""}${formatVolume(Math.abs(comparison.volumeDeltaKg), unit)} vs last`
              : undefined
          }
        />
      </div>

      <p className="text-center text-sm text-muted-foreground">{workoutDate}</p>

      <div className="space-y-3">
        <p className="font-semibold">Session log</p>
        {summary.exercises.length === 0 ? (
          <p className="text-sm text-muted-foreground">No sets logged.</p>
        ) : (
          <LazyScrollList
            items={summary.exercises}
            getKey={(exercise) => exercise.exerciseId ?? exercise.name}
            enableScrollContainer={false}
            initialCount={5}
            step={5}
            listClassName="space-y-4"
            renderItem={(exercise) => (
              <SessionExerciseLog
                exercise={exercise}
                comparison={comparison}
                editable={editable}
                sessionId={sessionId}
                onLogChanged={onLogChanged}
              />
            )}
          />
        )}
        {editable && sessionId && exercises.length > 0 && onLogChanged && (
          <AddForgottenExerciseSection
            sessionId={sessionId}
            exercises={exercises}
            onLogChanged={onLogChanged}
          />
        )}
      </div>
    </div>
  );
}
