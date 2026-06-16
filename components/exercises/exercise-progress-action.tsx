"use client";

import { useWeightUnit } from "@/components/providers/weight-unit-provider";
import {
  formatLoadLabel,
  formatTargetPrescription,
} from "@/lib/load-display";
import { formatTrajectoryNextAction, progressPhaseStyles } from "@/lib/progression-trajectory";
import type { ExerciseProgressTrajectory } from "@/lib/types";
import { cn } from "@/lib/utils";

interface ExerciseProgressActionProps {
  trajectory: ExerciseProgressTrajectory;
  variant?: "compact" | "full";
  className?: string;
}

export function ExerciseProgressAction({
  trajectory,
  variant = "full",
  className,
}: ExerciseProgressActionProps) {
  const { unit } = useWeightUnit();
  const styles = progressPhaseStyles(trajectory.phase);
  const prescription = formatTargetPrescription(
    trajectory.suggestedWeight,
    trajectory.suggestedReps,
    trajectory.exerciseType,
    unit
  );
  const nextAction = formatTrajectoryNextAction(trajectory, unit);

  if (variant === "compact") {
    return (
      <div className={cn("space-y-1.5", className)}>
        <p className="text-xs text-muted-foreground">
          Target{" "}
          <strong className="font-medium text-foreground tabular-nums">
            {prescription}
          </strong>
        </p>
        <span
          className={cn(
            "inline-flex rounded-full px-2 py-0.5 text-xs font-medium",
            styles.badge
          )}
        >
          {trajectory.shortLabel}
        </span>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "rounded-lg border px-3 py-2.5",
        styles.card,
        className
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Target
          </p>
          <p className="mt-0.5 font-semibold tabular-nums">{prescription}</p>
        </div>
        <span
          className={cn(
            "shrink-0 rounded-full px-2 py-0.5 text-xs font-medium",
            styles.badge
          )}
        >
          {trajectory.shortLabel}
        </span>
      </div>
      <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
        {nextAction}
      </p>
      {trajectory.phase !== "progress_weight" && (
        <p className="mt-1.5 text-[11px] text-muted-foreground/80 tabular-nums">
          Next load: {formatLoadLabel(trajectory.milestoneWeight, trajectory.exerciseType, unit)}{" "}
          after {trajectory.repRangeMax} reps twice
        </p>
      )}
    </div>
  );
}
