"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Plus } from "lucide-react";
import { createExercise } from "@/app/actions/exercises";
import { ExerciseForm } from "@/components/exercises/exercise-form";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ExerciseHistoryLink } from "@/components/exercises/exercise-history-link";
import { ExerciseMetaBadges } from "@/components/exercises/exercise-badges";
import { ExerciseNotes } from "@/components/exercises/exercise-notes";
import { LazyScrollList } from "@/components/dashboard/lazy-scroll-list";
import type { Exercise } from "@/lib/types";
import { cn } from "@/lib/utils";

interface PickOrCreateExerciseDialogProps {
  title: string;
  description?: string;
  exercises: Exercise[];
  excludedExerciseIds: string[];
  onSelect: (exercise: Exercise) => void | Promise<void>;
  onExerciseCreated?: (exercise: Exercise) => void;
  triggerLabel?: string;
  triggerVariant?: "default" | "secondary" | "outline";
  triggerClassName?: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function PickOrCreateExerciseDialog({
  title,
  description,
  exercises,
  excludedExerciseIds,
  onSelect,
  onExerciseCreated,
  triggerLabel = "Add exercise",
  triggerVariant = "outline",
  triggerClassName,
  open: controlledOpen,
  onOpenChange: controlledOnOpenChange,
}: PickOrCreateExerciseDialogProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen ?? internalOpen;
  const setOpen = controlledOnOpenChange ?? setInternalOpen;

  const [search, setSearch] = useState("");
  const [mode, setMode] = useState<"pick" | "create">("pick");
  const [pickingId, setPickingId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [draftName, setDraftName] = useState("");

  const excluded = new Set(excludedExerciseIds);
  const available = exercises.filter(
    (ex) =>
      !excluded.has(ex.id) &&
      ex.name.toLowerCase().includes(search.trim().toLowerCase())
  );

  const stockpileEmpty = exercises.length === 0;

  useEffect(() => {
    if (open && stockpileEmpty) setMode("create");
  }, [open, stockpileEmpty]);

  function resetDialog() {
    setSearch("");
    setMode(stockpileEmpty ? "create" : "pick");
    setPickingId(null);
    setCreating(false);
    setCreateError(null);
    setDraftName("");
  }

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (!next) resetDialog();
    else if (stockpileEmpty) setMode("create");
  }

  async function handlePick(exercise: Exercise) {
    setPickingId(exercise.id);
    try {
      await onSelect(exercise);
      setOpen(false);
      resetDialog();
    } catch {
      // Keep dialog open; parent/action handles messaging if needed
    } finally {
      setPickingId(null);
    }
  }

  async function handleCreate(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setCreating(true);
    setCreateError(null);
    const result = await createExercise(new FormData(e.currentTarget));
    setCreating(false);

    if (result?.error) {
      setCreateError(result.error);
      return;
    }

    if (!result.exercise) return;

    const created = result.exercise as Exercise;
    onExerciseCreated?.(created);
    await onSelect(created);
    setOpen(false);
    resetDialog();
  }

  function openCreateWithSearch() {
    setDraftName(search.trim());
    setMode("create");
  }

  const defaultTrigger = (
    <Button
      variant={triggerVariant}
      size="sm"
      className={cn("h-11", triggerClassName ?? "w-full")}
    >
      <Plus className="mr-2 h-4 w-4" />
      {triggerLabel}
    </Button>
  );

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger render={defaultTrigger} />
      <DialogContent className="flex max-h-[85vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-md">
        <div className="space-y-1 border-b p-4">
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            {description && <DialogDescription>{description}</DialogDescription>}
          </DialogHeader>
        </div>

        <div className={cn("flex-1 p-4", mode === "create" && "overflow-y-auto")}>
          {mode === "pick" ? (
            <div className="space-y-3">
              <Input
                placeholder="Search exercises..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="h-11"
                aria-label="Search exercises"
              />

              {available.length === 0 ? (
                <div className="space-y-3 rounded-lg border border-dashed bg-muted/20 px-4 py-6 text-center">
                  <p className="text-sm text-muted-foreground">
                    {stockpileEmpty
                      ? "Your stockpile is empty."
                      : search.trim()
                        ? `No exercises match "${search.trim()}".`
                        : "Every exercise in your stockpile is already added."}
                  </p>
                  <Button
                    type="button"
                    variant="secondary"
                    className="h-11 w-full"
                    onClick={openCreateWithSearch}
                  >
                    <Plus className="mr-2 h-4 w-4" />
                    Create new exercise
                  </Button>
                </div>
              ) : (
                <LazyScrollList
                  items={available}
                  getKey={(ex) => ex.id}
                  maxHeight="min(45vh,380px)"
                  initialCount={12}
                  step={12}
                  listClassName="space-y-1"
                  itemClassName="flex items-center gap-1"
                  renderItem={(ex) => (
                    <>
                      <button
                        type="button"
                        disabled={pickingId === ex.id}
                        onClick={() => handlePick(ex)}
                        className="flex min-h-[52px] flex-1 flex-col items-start justify-center rounded-lg border bg-card px-3 py-2 text-left transition-colors hover:bg-muted/60 active:bg-muted disabled:opacity-60"
                      >
                        <span className="font-medium leading-snug">{ex.name}</span>
                        <ExerciseMetaBadges
                          exerciseType={ex.exercise_type}
                          category={ex.category}
                          className="mt-1"
                        />
                        <ExerciseNotes notes={ex.notes} className="mt-1" />
                      </button>
                      <ExerciseHistoryLink
                        exerciseId={ex.id}
                        name={ex.name}
                        category={ex.category}
                        className="h-8 w-8"
                      />
                    </>
                  )}
                  footer={
                    <Button
                      type="button"
                      variant="ghost"
                      className="mt-2 h-11 w-full text-muted-foreground"
                      onClick={openCreateWithSearch}
                    >
                      <Plus className="mr-2 h-4 w-4" />
                      Create new exercise
                    </Button>
                  }
                />
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {!stockpileEmpty && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-9 px-0 text-muted-foreground"
                  onClick={() => setMode("pick")}
                >
                  ← Back to stockpile
                </Button>
              )}
              <ExerciseForm
                idPrefix="pick-create"
                key={draftName}
                exercise={draftName ? { name: draftName } : undefined}
                onSubmit={handleCreate}
                loading={creating}
                error={createError}
                submitLabel="Create & add"
              />
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
