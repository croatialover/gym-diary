"use client";

import { useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { useWeightUnit } from "@/components/providers/weight-unit-provider";
import { formatSetPrescription } from "@/lib/load-display";
import type { ExerciseType } from "@/lib/exercise-types";
import { fromDisplayWeight, toDisplayWeight } from "@/lib/weight-units";
import { cn } from "@/lib/utils";

interface ActiveSessionSetRowProps {
  setIndex: number;
  weight: number;
  reps: number;
  exerciseType: ExerciseType;
  indexLabel?: string;
  compact?: boolean;
  className?: string;
  onUpdate: (setIndex: number, weightKg: number, reps: number) => void;
  onDelete: (setIndex: number) => void;
}

export function ActiveSessionSetRow({
  setIndex,
  weight,
  reps,
  exerciseType,
  indexLabel,
  compact = false,
  className,
  onUpdate,
  onDelete,
}: ActiveSessionSetRowProps) {
  const { unit } = useWeightUnit();
  const isCalisthenic = exerciseType === "calisthenic";
  const [editing, setEditing] = useState(false);
  const [draftWeight, setDraftWeight] = useState(String(weight));
  const [draftReps, setDraftReps] = useState(String(reps));
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function startEdit() {
    setDraftWeight(String(toDisplayWeight(weight, unit)));
    setDraftReps(String(reps));
    setError(null);
    setEditing(true);
  }

  function cancelEdit() {
    setEditing(false);
    setError(null);
  }

  function saveEdit() {
    const r = parseInt(draftReps, 10);
    const wDisplay =
      isCalisthenic && draftWeight.trim() === "" ? 0 : parseFloat(draftWeight);
    const wKg =
      isCalisthenic && draftWeight.trim() === ""
        ? 0
        : fromDisplayWeight(wDisplay, unit);

    if (isCalisthenic) {
      if (isNaN(wDisplay) || wDisplay < 0 || isNaN(r) || r <= 0) {
        setError("Enter valid reps and added weight (or leave blank for bodyweight).");
        return;
      }
    } else if (isNaN(wDisplay) || wDisplay <= 0 || isNaN(r) || r <= 0) {
      setError("Enter valid weight and reps.");
      return;
    }

    onUpdate(setIndex, wKg, r);
    setEditing(false);
    setError(null);
  }

  if (editing) {
    return (
      <li className={cn("rounded-lg border bg-muted/15 px-3 py-3", className)}>
        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1">
            <label className="text-[10px] font-medium text-muted-foreground uppercase">
              {isCalisthenic ? `Added ${unit}` : `Weight ${unit}`}
            </label>
            <Input
              type="number"
              inputMode="decimal"
              step={unit === "lb" ? "1" : "0.5"}
              min={isCalisthenic ? 0 : undefined}
              value={draftWeight}
              onChange={(e) => setDraftWeight(e.target.value)}
              placeholder={isCalisthenic ? "0 = BW" : "60"}
              className={compact ? "h-9" : "h-10"}
            />
          </div>
          <div className="space-y-1">
            <label className="text-[10px] font-medium text-muted-foreground uppercase">
              Reps
            </label>
            <Input
              type="number"
              inputMode="numeric"
              value={draftReps}
              onChange={(e) => setDraftReps(e.target.value)}
              className={compact ? "h-9" : "h-10"}
            />
          </div>
        </div>
        {error && <p className="mt-2 text-xs text-destructive">{error}</p>}
        <div className="mt-3 flex gap-2">
          <Button size="sm" className="h-9 flex-1" onClick={saveEdit}>
            Save
          </Button>
          <Button size="sm" variant="outline" className="h-9 flex-1" onClick={cancelEdit}>
            Cancel
          </Button>
        </div>
      </li>
    );
  }

  return (
    <>
      <li
        className={cn(
          "flex items-center justify-between gap-2 rounded-lg border bg-muted/15",
          compact ? "px-2 py-1.5" : "px-3 py-2.5",
          className
        )}
      >
        {indexLabel && (
          <span className="text-xs text-muted-foreground tabular-nums">{indexLabel}</span>
        )}
        <span
          className={cn(
            "min-w-0 flex-1 tabular-nums",
            compact ? "text-xs text-muted-foreground" : "font-medium"
          )}
        >
          {formatSetPrescription(weight, reps, exerciseType, unit)}
        </span>
        <div className="flex shrink-0 items-center gap-0.5">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className={compact ? "h-7 w-7" : "h-8 w-8"}
            aria-label="Edit set"
            onClick={startEdit}
          >
            <Pencil className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className={cn(
              compact ? "h-7 w-7" : "h-8 w-8",
              "text-destructive hover:text-destructive"
            )}
            aria-label="Delete set"
            onClick={() => setDeleteOpen(true)}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </li>
      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete this set?"
        description="This removes the set from your current workout."
        confirmLabel="Delete set"
        onConfirm={async () => {
          onDelete(setIndex);
          return true;
        }}
      />
    </>
  );
}
