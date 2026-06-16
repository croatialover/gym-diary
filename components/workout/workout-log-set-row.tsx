"use client";

import { useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { deleteWorkoutLog, updateWorkoutLog } from "@/app/actions/workout-logs";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { useWeightUnit } from "@/components/providers/weight-unit-provider";
import { formatEstimated1rm, formatSetPrescription } from "@/lib/load-display";
import { fromDisplayWeight, toDisplayWeight } from "@/lib/weight-units";
import type { ExerciseType } from "@/lib/exercise-types";
import { cn } from "@/lib/utils";

interface WorkoutLogSetRowProps {
  logId: string;
  weight: number;
  reps: number;
  exerciseType: ExerciseType;
  isCalisthenic?: boolean;
  indexLabel?: string;
  showE1rm?: number;
  className?: string;
  onChanged?: (result: { sessionDeleted?: boolean }) => void;
}

export function WorkoutLogSetRow({
  logId,
  weight,
  reps,
  exerciseType,
  isCalisthenic,
  indexLabel,
  showE1rm,
  className,
  onChanged,
}: WorkoutLogSetRowProps) {
  const { unit } = useWeightUnit();
  const calisthenic = isCalisthenic ?? exerciseType === "calisthenic";
  const [editing, setEditing] = useState(false);
  const [draftWeight, setDraftWeight] = useState(String(weight));
  const [draftReps, setDraftReps] = useState(String(reps));
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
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

  async function saveEdit() {
    const r = parseInt(draftReps, 10);
    const wDisplay =
      calisthenic && draftWeight.trim() === "" ? 0 : parseFloat(draftWeight);
    const wKg =
      calisthenic && draftWeight.trim() === ""
        ? 0
        : fromDisplayWeight(wDisplay, unit);

    if (calisthenic) {
      if (isNaN(wDisplay) || wDisplay < 0 || isNaN(r) || r <= 0) {
        setError("Enter valid reps and added weight (or leave blank for bodyweight).");
        return;
      }
    } else if (isNaN(wDisplay) || wDisplay <= 0 || isNaN(r) || r <= 0) {
      setError("Enter valid weight and reps.");
      return;
    }

    setSaving(true);
    setError(null);
    const result = await updateWorkoutLog(logId, { weight: wKg, reps: r });
    setSaving(false);

    if (result.error) {
      setError(result.error);
      return;
    }

    setEditing(false);
    onChanged?.({ sessionDeleted: result.sessionDeleted });
  }

  async function confirmDelete() {
    setDeleting(true);
    const result = await deleteWorkoutLog(logId);
    setDeleting(false);

    if (result.error) {
      setError(result.error);
      return false;
    }

    onChanged?.({ sessionDeleted: result.sessionDeleted });
    return true;
  }

  if (editing) {
    return (
      <li className={cn("rounded-lg border bg-muted/15 px-3 py-3", className)}>
        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1">
            <label className="text-[10px] font-medium text-muted-foreground uppercase">
              {calisthenic ? `Added ${unit}` : `Weight ${unit}`}
            </label>
            <Input
              type="number"
              inputMode="decimal"
              step="0.5"
              min={calisthenic ? 0 : undefined}
              value={draftWeight}
              onChange={(e) => setDraftWeight(e.target.value)}
              placeholder={calisthenic ? "0 = BW" : "60"}
              className="h-10"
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
              className="h-10"
            />
          </div>
        </div>
        {error && <p className="mt-2 text-xs text-destructive">{error}</p>}
        <div className="mt-3 flex gap-2">
          <Button
            size="sm"
            className="h-9 flex-1"
            disabled={saving}
            onClick={() => void saveEdit()}
          >
            {saving ? "Saving…" : "Save"}
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="h-9 flex-1"
            disabled={saving}
            onClick={cancelEdit}
          >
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
          "flex items-center justify-between gap-2 rounded-lg border bg-muted/15 px-3 py-2.5",
          className
        )}
      >
        {indexLabel && (
          <span className="text-xs text-muted-foreground tabular-nums">{indexLabel}</span>
        )}
        <span className="min-w-0 flex-1 font-medium tabular-nums">
          {formatSetPrescription(weight, reps, exerciseType, unit)}
        </span>
        {showE1rm != null && showE1rm > 0 && (
          <span className="hidden text-xs text-muted-foreground tabular-nums sm:inline">
            {formatEstimated1rm(showE1rm, unit)}
          </span>
        )}
        <div className="flex shrink-0 items-center gap-0.5">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            aria-label="Edit set"
            onClick={startEdit}
          >
            <Pencil className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-destructive hover:text-destructive"
            aria-label="Delete set"
            onClick={() => setDeleteOpen(true)}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </li>
      {error && !editing && (
        <p className="-mt-1 mb-1 px-1 text-xs text-destructive">{error}</p>
      )}
      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete this set?"
        description="This removes the logged set from your history. Session totals will update automatically."
        confirmLabel="Delete set"
        loading={deleting}
        onConfirm={confirmDelete}
      />
    </>
  );
}
