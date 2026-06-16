"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useWeightUnit } from "@/components/providers/weight-unit-provider";
import type { ExerciseType } from "@/lib/exercise-types";
import { fromDisplayWeight } from "@/lib/weight-units";

interface AddForgottenSetFormProps {
  exerciseType: ExerciseType;
  saving?: boolean;
  onSubmit: (weightKg: number, reps: number) => void | Promise<void>;
  onCancel?: () => void;
  className?: string;
}

export function AddForgottenSetForm({
  exerciseType,
  saving = false,
  onSubmit,
  onCancel,
  className,
}: AddForgottenSetFormProps) {
  const { unit } = useWeightUnit();
  const isCalisthenic = exerciseType === "calisthenic";
  const [weight, setWeight] = useState("");
  const [reps, setReps] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit() {
    const r = parseInt(reps, 10);
    let wKg: number;

    if (isCalisthenic && weight.trim() === "") {
      wKg = 0;
    } else {
      const wDisplay = parseFloat(weight);
      if (isCalisthenic) {
        if (isNaN(wDisplay) || wDisplay < 0 || isNaN(r) || r <= 0) {
          setError("Enter valid reps and added weight (or leave blank for bodyweight).");
          return;
        }
      } else if (isNaN(wDisplay) || wDisplay <= 0 || isNaN(r) || r <= 0) {
        setError("Enter valid weight and reps.");
        return;
      }
      wKg = fromDisplayWeight(wDisplay, unit);
    }

    if (isNaN(r) || r <= 0) {
      setError("Enter valid reps.");
      return;
    }

    setError(null);
    await onSubmit(wKg, r);
    setWeight("");
    setReps("");
  }

  return (
    <div className={className}>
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
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
            placeholder={isCalisthenic ? "0 = BW" : unit === "lb" ? "135" : "60"}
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
            value={reps}
            onChange={(e) => setReps(e.target.value)}
            placeholder="10"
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
          onClick={() => void handleSubmit()}
        >
          {saving ? "Saving…" : "Add set"}
        </Button>
        {onCancel && (
          <Button
            size="sm"
            variant="outline"
            className="h-9 flex-1"
            disabled={saving}
            onClick={onCancel}
          >
            Cancel
          </Button>
        )}
      </div>
    </div>
  );
}

export function AddForgottenSetTrigger({
  onClick,
  className,
}: {
  onClick: () => void;
  className?: string;
}) {
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className={className ?? "h-9 w-full"}
      onClick={onClick}
    >
      <Plus className="mr-1.5 h-3.5 w-3.5" />
      Add forgotten set
    </Button>
  );
}
