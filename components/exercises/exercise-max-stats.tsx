"use client";

import { useWeightUnit } from "@/components/providers/weight-unit-provider";
import {
  formatBestPrescription,
  formatHeaviestPrescription,
} from "@/lib/load-display";
import { ExerciseProgressAction } from "@/components/exercises/exercise-progress-action";
import type { ExerciseMaxStats } from "@/lib/types";

interface ExerciseMaxStatsProps {
  stats?: ExerciseMaxStats | null;
  className?: string;
  showProgress?: boolean;
}

export function ExerciseMaxStatsDisplay({
  stats,
  className,
  showProgress = false,
}: ExerciseMaxStatsProps) {
  const { unit } = useWeightUnit();
  const exerciseType = stats?.exerciseType ?? "compound";
  const hasBest =
    stats &&
    (stats.currentMaxWeight > 0 ||
      stats.currentMaxReps > 0 ||
      stats.lastReps != null);
  const hasHeavy = stats && stats.lastWeight != null && stats.lastReps != null;

  if (!hasBest && !hasHeavy) {
    return (
      <p className={className ?? "text-xs text-muted-foreground"}>No logs yet</p>
    );
  }

  return (
    <div className={className ?? "space-y-2"}>
      <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
        {hasBest && (
          <span>
            Best{" "}
            <strong className="font-medium text-foreground tabular-nums">
              {formatBestPrescription(
                stats!.currentMaxWeight,
                stats!.currentMaxReps,
                exerciseType,
                unit
              )}
            </strong>
          </span>
        )}
        {hasHeavy && (
          <span>
            Last heaviest{" "}
            <strong className="font-medium text-foreground tabular-nums">
              {formatHeaviestPrescription(
                stats!.lastWeight!,
                stats!.lastReps!,
                exerciseType,
                unit
              )}
            </strong>
          </span>
        )}
      </div>
      {showProgress && stats?.trajectory && (
        <ExerciseProgressAction trajectory={stats.trajectory} variant="compact" />
      )}
    </div>
  );
}
