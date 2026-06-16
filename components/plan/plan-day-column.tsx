"use client";

import { useState } from "react";
import { useDroppable } from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, Pencil, Trash2, X } from "lucide-react";
import { AddExerciseToDayDialog } from "@/components/plan/add-exercise-to-day-dialog";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { ExerciseMaxStatsDisplay } from "@/components/exercises/exercise-max-stats";
import { ExerciseHistoryLink } from "@/components/exercises/exercise-history-link";
import { ExerciseMetaBadges } from "@/components/exercises/exercise-badges";
import type { Exercise, ExerciseMaxMap, ExerciseMaxStats } from "@/lib/types";
import type { PlanDayWithExercises } from "@/lib/workout-plan-types";
import type { PlanExerciseDragData } from "@/lib/workout-plan-types";
import { cn } from "@/lib/utils";

interface PlanDayColumnProps {
  day: PlanDayWithExercises;
  exercises: Exercise[];
  exerciseMaxMap: ExerciseMaxMap;
  enableDrag: boolean;
  onRemove: (planDayExerciseId: string, planDayId: string) => void;
  onUpdateDay: (dayId: string, name: string, focus: string) => void;
  onDeleteDay: (dayId: string) => void | boolean | Promise<void | boolean>;
  canDeleteDay: boolean;
  onExerciseAdded: (exercise: Exercise) => void;
  onExerciseCreated?: (exercise: Exercise) => void;
}

export function PlanDayColumn({
  day,
  exercises,
  exerciseMaxMap,
  enableDrag,
  onRemove,
  onUpdateDay,
  onDeleteDay,
  canDeleteDay,
  onExerciseAdded,
  onExerciseCreated,
}: PlanDayColumnProps) {
  const [editing, setEditing] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [name, setName] = useState(day.name);
  const [focus, setFocus] = useState(day.focus_muscles);

  const { setNodeRef, isOver } = useDroppable({ id: `day-${day.id}` });
  const exerciseIds = day.plan_day_exercises.map((e) => e.id);
  const existingIds = day.plan_day_exercises.map((e) => e.exercise_id);

  function saveDayEdit() {
    onUpdateDay(day.id, name, focus);
    setEditing(false);
  }

  return (
    <div
      ref={setNodeRef}
      className={cn(
        "flex w-[min(100%,300px)] shrink-0 snap-center flex-col rounded-xl border bg-card min-h-[200px]",
        isOver && "ring-2 ring-primary ring-offset-2"
      )}
    >
      <div className="border-b p-3">
        {editing ? (
          <div className="space-y-2">
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-10 font-semibold"
              placeholder="Day name"
            />
            <Input
              value={focus}
              onChange={(e) => setFocus(e.target.value)}
              className="h-9 text-sm"
              placeholder="Focus muscles (optional)"
            />
            <div className="flex gap-2">
              <Button size="sm" onClick={saveDayEdit} className="flex-1 h-9">
                Save
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setEditing(false)} className="h-9">
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h4 className="font-semibold leading-tight">{day.name}</h4>
              {day.focus_muscles && (
                <p className="mt-0.5 text-xs text-muted-foreground">{day.focus_muscles}</p>
              )}
            </div>
            <div className="flex shrink-0 gap-0.5">
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={() => setEditing(true)}
              >
                <Pencil className="h-3.5 w-3.5" />
              </Button>
              {canDeleteDay && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-destructive hover:text-destructive"
                  onClick={() => setDeleteOpen(true)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              )}
            </div>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete training day?"
        description={`"${day.name}" and all exercises on this day will be removed from your plan.`}
        confirmLabel="Delete day"
        onConfirm={() => onDeleteDay(day.id)}
      />

      <div className="flex flex-1 flex-col p-3">
        <SortableContext items={exerciseIds} strategy={verticalListSortingStrategy}>
          <ul className="flex flex-1 flex-col gap-2">
            {day.plan_day_exercises.length === 0 ? (
              <li className="flex flex-1 items-center justify-center rounded-lg border border-dashed p-4 text-center text-xs text-muted-foreground">
                No exercises yet
              </li>
            ) : (
              day.plan_day_exercises.map((item) =>
                enableDrag ? (
                  <SortablePlanExercise
                    key={item.id}
                    item={item}
                    planDayId={day.id}
                    stats={exerciseMaxMap[item.exercise_id]}
                    onRemove={() => onRemove(item.id, day.id)}
                  />
                ) : (
                  <StaticPlanExercise
                    key={item.id}
                    item={item}
                    stats={exerciseMaxMap[item.exercise_id]}
                    onRemove={() => onRemove(item.id, day.id)}
                  />
                )
              )
            )}
          </ul>
        </SortableContext>

        <AddExerciseToDayDialog
          planDayId={day.id}
          dayName={day.name}
          exercises={exercises}
          existingExerciseIds={existingIds}
          onAdded={onExerciseAdded}
          onExerciseCreated={onExerciseCreated}
        />
      </div>
    </div>
  );
}

function PlanExerciseInfo({
  name,
  category,
  exerciseType,
  stats,
}: {
  name: string;
  category: string;
  exerciseType: Exercise["exercise_type"];
  stats?: ExerciseMaxStats;
}) {
  return (
    <div className="min-w-0 flex-1">
      <p className="truncate text-sm font-medium">{name}</p>
      <ExerciseMetaBadges
        exerciseType={exerciseType}
        category={category}
        className="mt-1"
      />
      <ExerciseMaxStatsDisplay stats={stats} className="mt-1 text-[11px] leading-snug" />
    </div>
  );
}

function PlanExerciseActions({
  exerciseId,
  name,
  category,
  onRemove,
}: {
  exerciseId: string;
  name: string;
  category: string;
  onRemove: () => void;
}) {
  return (
    <div className="flex shrink-0 flex-col items-center justify-center gap-0">
      <ExerciseHistoryLink
        exerciseId={exerciseId}
        name={name}
        category={category}
        className="h-8 w-8"
      />
      <Button
        variant="ghost"
        size="icon"
        className="h-8 w-8 shrink-0 text-destructive hover:text-destructive"
        onClick={onRemove}
      >
        <Trash2 className="h-3.5 w-3.5" />
      </Button>
    </div>
  );
}

function StaticPlanExercise({
  item,
  stats,
  onRemove,
}: {
  item: PlanDayWithExercises["plan_day_exercises"][0];
  stats?: ExerciseMaxStats;
  onRemove: () => void;
}) {
  const category = item.exercises?.category ?? "";
  const name = item.exercises?.name ?? "Unknown";
  const exerciseType = item.exercises?.exercise_type ?? "compound";

  return (
    <li className="flex items-center gap-2 rounded-lg border bg-background p-2">
      <PlanExerciseInfo
        name={name}
        category={category}
        exerciseType={exerciseType}
        stats={stats}
      />
      <PlanExerciseActions
        exerciseId={item.exercise_id}
        name={name}
        category={category}
        onRemove={onRemove}
      />
    </li>
  );
}

function SortablePlanExercise({
  item,
  planDayId,
  stats,
  onRemove,
}: {
  item: PlanDayWithExercises["plan_day_exercises"][0];
  planDayId: string;
  stats?: ExerciseMaxStats;
  onRemove: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: item.id,
    data: {
      type: "plan-exercise",
      planDayExerciseId: item.id,
      exerciseId: item.exercise_id,
      planDayId,
    } satisfies PlanExerciseDragData,
  });

  const style = { transform: CSS.Transform.toString(transform), transition };
  const category = item.exercises?.category ?? "";
  const name = item.exercises?.name ?? "Unknown";
  const exerciseType = item.exercises?.exercise_type ?? "compound";

  return (
    <li
      ref={setNodeRef}
      style={style}
      className={cn(
        "flex items-center gap-2 rounded-lg border bg-background p-2 touch-manipulation",
        isDragging && "opacity-50 shadow-md z-10"
      )}
    >
      <button
        type="button"
        aria-label="Drag to reorder"
        className="flex h-10 w-8 shrink-0 cursor-grab touch-none items-center justify-center self-center text-muted-foreground active:cursor-grabbing"
        {...listeners}
        {...attributes}
      >
        <GripVertical className="h-5 w-5" />
      </button>
      <PlanExerciseInfo
        name={name}
        category={category}
        exerciseType={exerciseType}
        stats={stats}
      />
      <PlanExerciseActions
        exerciseId={item.exercise_id}
        name={name}
        category={category}
        onRemove={onRemove}
      />
    </li>
  );
}
