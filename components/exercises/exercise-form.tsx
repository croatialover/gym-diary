"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  EXERCISE_TYPE_OPTIONS,
  isExerciseType,
  type ExerciseType,
} from "@/lib/exercise-types";
import type { Exercise } from "@/lib/types";

interface ExerciseFormProps {
  exercise?: Partial<Exercise> & { name?: string };
  onSubmit: (e: FormEvent<HTMLFormElement>) => void;
  loading: boolean;
  error: string | null;
  submitLabel?: string;
  idPrefix?: string;
}

export function ExerciseForm({
  exercise,
  onSubmit,
  loading,
  error,
  submitLabel,
  idPrefix = "exercise",
}: ExerciseFormProps) {
  const nameId = `${idPrefix}-name`;
  const typeId = `${idPrefix}-type`;
  const categoryId = `${idPrefix}-category`;
  const notesId = `${idPrefix}-notes`;

  const [exerciseType, setExerciseType] = useState<ExerciseType | null>(
    exercise?.exercise_type ?? null
  );

  useEffect(() => {
    setExerciseType(exercise?.exercise_type ?? null);
  }, [exercise?.id, exercise?.exercise_type]);

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {error && (
        <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="space-y-2">
        <Label htmlFor={nameId}>Name</Label>
        <Input
          id={nameId}
          name="name"
          defaultValue={exercise?.name}
          placeholder="e.g. Bench Press"
          required
          className="h-11"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor={typeId}>Type</Label>
        <Select
          value={exerciseType}
          onValueChange={(value) => {
            if (value && isExerciseType(value)) setExerciseType(value);
          }}
        >
          <SelectTrigger id={typeId} className="h-11 w-full">
            <SelectValue placeholder="Select type" />
          </SelectTrigger>
          <SelectContent>
            {EXERCISE_TYPE_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <input type="hidden" name="exercise_type" value={exerciseType ?? ""} />
      </div>
      <div className="space-y-2">
        <Label htmlFor={categoryId}>Category (optional)</Label>
        <Input
          id={categoryId}
          name="category"
          defaultValue={exercise?.category ?? ""}
          placeholder="e.g. Push, Chest, Machines..."
          className="h-11"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor={notesId}>Notes (optional)</Label>
        <Input
          id={notesId}
          name="notes"
          defaultValue={exercise?.notes ?? ""}
          placeholder="Form cues, machine number..."
          className="h-11"
        />
      </div>
      <Button
        type="submit"
        className="h-11 w-full"
        disabled={loading || exerciseType === null}
      >
        {loading
          ? "Saving..."
          : submitLabel ?? (exercise ? "Save Changes" : "Add to Stockpile")}
      </Button>
    </form>
  );
}
