"use client";

import { useMemo, useState, type FormEvent } from "react";
import { Dumbbell, Pencil, Plus, Trash2 } from "lucide-react";
import { createExercise, deleteExercise, updateExercise } from "@/app/actions/exercises";
import { ExerciseForm } from "@/components/exercises/exercise-form";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ExerciseMaxStatsDisplay } from "@/components/exercises/exercise-max-stats";
import { ExerciseHistoryLink } from "@/components/exercises/exercise-history-link";
import { ExerciseMetaBadges } from "@/components/exercises/exercise-badges";
import { ExerciseNotes } from "@/components/exercises/exercise-notes";
import { LazyScrollList } from "@/components/dashboard/lazy-scroll-list";
import { uniqueCategories } from "@/lib/exercise-categories";
import type { Exercise, ExerciseMaxMap } from "@/lib/types";
import { cn } from "@/lib/utils";

interface ExerciseStockpileProps {
  exercises: Exercise[];
  exerciseMaxMap: ExerciseMaxMap;
}

export function ExerciseStockpile({ exercises: initial, exerciseMaxMap }: ExerciseStockpileProps) {
  const [exercises, setExercises] = useState(initial);
  const [filter, setFilter] = useState<string>("All");
  const [open, setOpen] = useState(false);
  const [editExercise, setEditExercise] = useState<Exercise | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Exercise | null>(null);

  const customCategories = useMemo(() => uniqueCategories(exercises), [exercises]);

  const filtered = useMemo(() => {
    if (filter === "All") return exercises;
    return exercises.filter((e) => e.category?.trim() === filter);
  }, [exercises, filter]);

  async function handleCreate(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setLoading(true);
    setError(null);
    const result = await createExercise(new FormData(form));
    if (result?.error) {
      setError(result.error);
      setLoading(false);
      return;
    }
    if (result.exercise) {
      setExercises((prev) =>
        [...prev, result.exercise as Exercise].sort((a, b) =>
          a.name.localeCompare(b.name)
        )
      );
    }
    form.reset();
    setOpen(false);
    setLoading(false);
  }

  async function handleUpdate(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!editExercise) return;
    const form = e.currentTarget;
    setLoading(true);
    setError(null);
    const fd = new FormData(form);
    fd.set("id", editExercise.id);
    const result = await updateExercise(fd);
    if (result?.error) {
      setError(result.error);
      setLoading(false);
      return;
    }
    setExercises((prev) =>
      prev
        .map((ex) =>
          ex.id === editExercise.id
            ? {
                ...ex,
                name: (form.elements.namedItem("name") as HTMLInputElement).value,
                category:
                  (form.elements.namedItem("category") as HTMLInputElement).value.trim() ||
                  "",
                notes:
                  (form.elements.namedItem("notes") as HTMLInputElement).value.trim() ||
                  null,
                exercise_type: (
                  form.elements.namedItem("exercise_type") as HTMLInputElement
                ).value as Exercise["exercise_type"],
              }
            : ex
        )
        .sort((a, b) => a.name.localeCompare(b.name))
    );
    setEditExercise(null);
    setLoading(false);
  }

  async function handleDeleteConfirm() {
    if (!deleteTarget) return false;
    const result = await deleteExercise(deleteTarget.id);
    if (result?.error) {
      setError(result.error);
      return false;
    }
    setExercises((prev) => prev.filter((e) => e.id !== deleteTarget.id));
    setDeleteTarget(null);
    return true;
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary/10">
              <Dumbbell className="h-5 w-5 text-primary" />
            </div>
            <div>
              <CardTitle>Exercise Stockpile</CardTitle>
              <CardDescription>
                {exercises.length} exercise{exercises.length !== 1 ? "s" : ""} in your library
                {customCategories.length > 0
                  ? ` · ${customCategories.length} categor${customCategories.length !== 1 ? "ies" : "y"}`
                  : ""}
              </CardDescription>
            </div>
          </div>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger
              render={
                <Button size="lg" className="h-11 w-full shrink-0 sm:w-auto">
                  <Plus className="mr-2 h-4 w-4" />
                  Add Exercise
                </Button>
              }
            />
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>New Exercise</DialogTitle>
              </DialogHeader>
              <ExerciseForm onSubmit={handleCreate} loading={loading} error={error} />
            </DialogContent>
          </Dialog>
        </CardHeader>
      </Card>

      {customCategories.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Filter by category</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              <FilterChip active={filter === "All"} onClick={() => setFilter("All")} label="All" />
              {customCategories.map((cat) => (
                <FilterChip
                  key={cat}
                  active={filter === cat}
                  onClick={() => setFilter(cat)}
                  label={cat}
                />
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {error && !open && !editExercise && (
        <Card className="border-destructive/30 bg-destructive/5">
          <CardContent className="py-3 text-sm text-destructive">{error}</CardContent>
        </Card>
      )}

      {filtered.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-muted">
              <Dumbbell className="h-6 w-6 text-muted-foreground" />
            </div>
            <p className="font-medium">
              {exercises.length === 0 ? "Stockpile is empty" : "No matches"}
            </p>
            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
              {exercises.length === 0
                ? "Add exercises here, then assign them to days on your training plan."
                : "Try a different category filter."}
            </p>
            {exercises.length === 0 && (
              <Button className="mt-4 h-11" onClick={() => setOpen(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Add first exercise
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <LazyScrollList
          items={filtered}
          getKey={(exercise) => exercise.id}
          layout="grid"
          gridClassName="gap-3 sm:grid-cols-2 lg:grid-cols-3"
          enableScrollContainer={false}
          initialCount={12}
          step={12}
          renderItem={(exercise) => (
            <Card className="flex flex-col">
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <CardTitle className="text-base leading-snug">{exercise.name}</CardTitle>
                    <ExerciseMetaBadges
                      exerciseType={exercise.exercise_type}
                      category={exercise.category}
                      className="mt-1.5"
                    />
                  </div>
                  <ExerciseHistoryLink
                    exerciseId={exercise.id}
                    name={exercise.name}
                    category={exercise.category}
                    className="h-8 w-8 shrink-0"
                  />
                </div>
                <ExerciseMaxStatsDisplay
                  stats={exerciseMaxMap[exercise.id]}
                  showProgress
                />
              </CardHeader>
              {exercise.notes && (
                <CardContent className="pt-0 pb-2">
                  <ExerciseNotes notes={exercise.notes} />
                </CardContent>
              )}
              <CardFooter className="mt-auto gap-2 border-t bg-muted/30 pt-3">
                <Button
                  variant="outline"
                  size="sm"
                  className="h-9 flex-1"
                  onClick={() => setEditExercise(exercise)}
                >
                  <Pencil className="mr-1.5 h-3.5 w-3.5" />
                  Edit
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-9 flex-1 text-destructive hover:text-destructive"
                  onClick={() => setDeleteTarget(exercise)}
                >
                  <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                  Delete
                </Button>
              </CardFooter>
            </Card>
          )}
        />
      )}

      <Dialog open={!!editExercise} onOpenChange={(v) => !v && setEditExercise(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Exercise</DialogTitle>
          </DialogHeader>
          {editExercise && (
            <ExerciseForm
              exercise={editExercise}
              onSubmit={handleUpdate}
              loading={loading}
              error={error}
            />
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete exercise?"
        description={
          deleteTarget
            ? `"${deleteTarget.name}" will be removed from your stockpile and training plan.`
            : ""
        }
        confirmLabel="Delete"
        onConfirm={handleDeleteConfirm}
      />
    </div>
  );
}

function FilterChip({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "shrink-0 cursor-pointer rounded-full px-3 py-1.5 text-sm font-medium transition-colors",
        active
          ? "bg-primary text-primary-foreground"
          : "bg-muted text-muted-foreground hover:bg-muted/80"
      )}
    >
      {label}
    </button>
  );
}
