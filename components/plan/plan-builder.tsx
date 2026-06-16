"use client";

import { useEffect, useState } from "react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { deletePlanDay, removeExerciseFromDay, reorderDayExercises, updatePlanDay } from "@/app/actions/plan";
import { PlanDayColumn } from "@/components/plan/plan-day-column";
import { AddDayDialog } from "@/components/plan/add-day-dialog";
import type { Exercise, ExerciseMaxMap } from "@/lib/types";
import type {
  DragItemData,
  PlanDayWithExercises,
  TrainingPlanFull,
} from "@/lib/workout-plan-types";

interface PlanBuilderProps {
  plan: TrainingPlanFull;
  exercises: Exercise[];
  exerciseMaxMap: ExerciseMaxMap;
}

export function PlanBuilder({ plan: initialPlan, exercises: initialExercises, exerciseMaxMap }: PlanBuilderProps) {
  const [plan, setPlan] = useState(initialPlan);
  const [exercises, setExercises] = useState(initialExercises);
  const [activeDrag, setActiveDrag] = useState<DragItemData | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const enableDrag = mounted;

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 200, tolerance: 8 },
    })
  );

  function findDay(dayId: string) {
    return plan.plan_days.find((d) => d.id === dayId);
  }

  async function handleDragEnd(event: DragEndEvent) {
    setActiveDrag(null);
    const { active, over } = event;
    if (!over) return;

    const data = active.data.current as DragItemData | undefined;
    if (!data || data.type !== "plan-exercise") return;

    const overId = over.id as string;
    if (overId.startsWith("day-")) return;

    const sourceDay = findDay(data.planDayId);
    if (!sourceDay) return;
    const ids = sourceDay.plan_day_exercises.map((e) => e.id);
    const oldIndex = ids.indexOf(data.planDayExerciseId);
    const newIndex = ids.indexOf(overId);
    if (oldIndex === -1 || newIndex === -1 || oldIndex === newIndex) return;
    const reordered = [...ids];
    reordered.splice(oldIndex, 1);
    reordered.splice(newIndex, 0, data.planDayExerciseId);
    await handleReorder(data.planDayId, reordered);
  }

  function handleDragStart(event: DragStartEvent) {
    setActiveDrag(event.active.data.current as DragItemData);
  }

  async function handleRemove(planDayExerciseId: string, planDayId: string) {
    const result = await removeExerciseFromDay(planDayExerciseId);
    if (result?.error) return;
    setPlan((prev) => ({
      ...prev,
      plan_days: prev.plan_days.map((day) =>
        day.id === planDayId
          ? {
              ...day,
              plan_day_exercises: day.plan_day_exercises.filter(
                (e) => e.id !== planDayExerciseId
              ),
            }
          : day
      ),
    }));
  }

  async function handleReorder(planDayId: string, orderedIds: string[]) {
    const result = await reorderDayExercises(planDayId, orderedIds);
    if (result?.error) return;
    setPlan((prev) => ({
      ...prev,
      plan_days: prev.plan_days.map((day) => {
        if (day.id !== planDayId) return day;
        const map = new Map(day.plan_day_exercises.map((e) => [e.id, e]));
        return {
          ...day,
          plan_day_exercises: orderedIds
            .map((id, i) => {
              const ex = map.get(id);
              return ex ? { ...ex, sort_order: i } : null;
            })
            .filter(Boolean) as PlanDayWithExercises["plan_day_exercises"],
        };
      }),
    }));
  }

  async function handleUpdateDay(dayId: string, name: string, focus_muscles: string) {
    const fd = new FormData();
    fd.set("id", dayId);
    fd.set("name", name);
    fd.set("focus_muscles", focus_muscles);
    const result = await updatePlanDay(fd);
    if (result?.error) return;
    setPlan((prev) => ({
      ...prev,
      plan_days: prev.plan_days.map((d) =>
        d.id === dayId ? { ...d, name, focus_muscles } : d
      ),
    }));
  }

  async function handleDeleteDay(dayId: string) {
    const result = await deletePlanDay(dayId);
    if (result?.error) return false;
    setPlan((prev) => ({
      ...prev,
      plan_days: prev.plan_days.filter((d) => d.id !== dayId),
    }));
    return true;
  }

  const canDeleteDay = plan.plan_days.length > 1;

  function handleExerciseCreated(exercise: Exercise) {
    setExercises((prev) =>
      [...prev, exercise].sort((a, b) => a.name.localeCompare(b.name))
    );
  }

  function handleExerciseAdded(planDayId: string, exercise: Exercise) {
    setPlan((prev) => ({
      ...prev,
      plan_days: prev.plan_days.map((day) => {
        if (day.id !== planDayId) return day;
        const maxOrder = day.plan_day_exercises.reduce(
          (m, e) => Math.max(m, e.sort_order),
          -1
        );
        return {
          ...day,
          plan_day_exercises: [
            ...day.plan_day_exercises,
            {
              id: `temp-${Date.now()}`,
              plan_day_id: planDayId,
              exercise_id: exercise.id,
              sort_order: maxOrder + 1,
              created_at: new Date().toISOString(),
              exercises: {
                id: exercise.id,
                name: exercise.name,
                category: exercise.category,
                exercise_type: exercise.exercise_type,
              },
            },
          ],
        };
      }),
    }));
  }

  const dayColumns = plan.plan_days.map((day) => (
    <PlanDayColumn
      key={day.id}
      day={day}
      exercises={exercises}
      exerciseMaxMap={exerciseMaxMap}
      enableDrag={enableDrag}
      onRemove={handleRemove}
      onUpdateDay={handleUpdateDay}
      onDeleteDay={handleDeleteDay}
      canDeleteDay={canDeleteDay}
      onExerciseAdded={(ex) => handleExerciseAdded(day.id, ex)}
      onExerciseCreated={handleExerciseCreated}
    />
  ));

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Tap <strong>Add exercise</strong> on any day. Drag the handle to reorder
        within a day — press and hold briefly on mobile before dragging.
      </p>

      <div>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-semibold">Training Days</h3>
          <AddDayDialog planId={plan.id} />
        </div>

        {enableDrag ? (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
          >
            <div className="flex gap-4 overflow-x-auto pb-4 snap-x snap-mandatory">
              {dayColumns}
            </div>
            <DragOverlay>
              {activeDrag?.type === "plan-exercise" && (
                <div className="rounded-lg border bg-card px-4 py-3 shadow-lg">
                  {findDay(activeDrag.planDayId)?.plan_day_exercises.find(
                    (e) => e.id === activeDrag.planDayExerciseId
                  )?.exercises?.name ?? "Exercise"}
                </div>
              )}
            </DragOverlay>
          </DndContext>
        ) : (
          <div className="flex gap-4 overflow-x-auto pb-4 snap-x snap-mandatory">
            {dayColumns}
          </div>
        )}
      </div>
    </div>
  );
}
