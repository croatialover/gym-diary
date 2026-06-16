"use client";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { LazyScrollList } from "@/components/dashboard/lazy-scroll-list";
import { ExerciseMetaBadges } from "@/components/exercises/exercise-badges";
import { ExerciseHistoryLink } from "@/components/exercises/exercise-history-link";
import { useWeightUnit } from "@/components/providers/weight-unit-provider";
import { formatBestWeightStat, formatEstimated1rm } from "@/lib/load-display";
import { resolveExerciseType } from "@/lib/progression-trajectory";
import type { ExerciseMaximum } from "@/lib/types";

interface CurrentMaximumsProps {
  maximums: ExerciseMaximum[];
}

export function CurrentMaximums({ maximums }: CurrentMaximumsProps) {
  const { unit } = useWeightUnit();

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle>Current Maximums</CardTitle>
        <CardDescription>
          Top lifts by estimated 1RM
          {maximums.length > 0 && (
            <span className="text-muted-foreground"> · {maximums.length} exercises</span>
          )}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <LazyScrollList
          items={maximums}
          getKey={(item) => item.exerciseId}
          maxHeight="min(45vh,480px)"
          initialCount={8}
          emptyState={
            <p className="py-8 text-center text-sm text-muted-foreground">
              Finish a workout session to see your best lifts here.
            </p>
          }
          renderItem={(item, index) => {
            const exerciseType = resolveExerciseType(item.exerciseType);
            return (
            <div className="flex items-center gap-3 rounded-lg border bg-muted/20 px-3 py-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                {index + 1}
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-medium leading-snug">{item.exerciseName}</p>
                <ExerciseMetaBadges
                  exerciseType={exerciseType}
                  category={item.category}
                  className="mt-1"
                />
                <p className="mt-1 text-xs text-muted-foreground">
                  Logged {item.lastLogDate}
                </p>
              </div>
              <ExerciseHistoryLink
                exerciseId={item.exerciseId}
                name={item.exerciseName}
                category={item.category}
                className="h-8 w-8"
              />
              <div className="shrink-0 text-right">
                {item.maxEstimated1rm > 0 ? (
                  <>
                    <p className="text-sm font-semibold tabular-nums">
                      {formatEstimated1rm(item.maxEstimated1rm, unit)}
                    </p>
                    <p className="text-xs text-muted-foreground tabular-nums">
                      {formatBestWeightStat(item.maxWeight, exerciseType, unit)} max
                    </p>
                  </>
                ) : (
                  <p className="text-sm font-semibold tabular-nums">
                    {formatBestWeightStat(item.maxWeight, exerciseType, unit)} max
                  </p>
                )}
              </div>
            </div>
            );
          }}
        />
      </CardContent>
    </Card>
  );
}
