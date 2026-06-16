"use client";

import Link from "next/link";
import { ArrowRight, TrendingUp } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { LazyScrollList } from "@/components/dashboard/lazy-scroll-list";
import { buttonVariants } from "@/components/ui/button";
import { ExerciseMetaBadges } from "@/components/exercises/exercise-badges";
import { useWeightUnit } from "@/components/providers/weight-unit-provider";
import {
  formatHeaviestPrescription,
  formatTargetPrescription,
} from "@/lib/load-display";
import { formatTrajectoryNextAction, progressPhaseStyles } from "@/lib/progression-trajectory";
import { ExerciseHistoryLink } from "@/components/exercises/exercise-history-link";
import type { NextWorkoutTarget } from "@/lib/types";
import { cn } from "@/lib/utils";

interface NextWorkoutTargetsProps {
  targets: NextWorkoutTarget[];
  suggestedDayName?: string | null;
  suggestedDayFocus?: string | null;
  untrackedCount?: number;
}

export function NextWorkoutTargets({
  targets,
  suggestedDayName,
  suggestedDayFocus,
  untrackedCount = 0,
}: NextWorkoutTargetsProps) {
  const { unit } = useWeightUnit();

  return (
    <Card className="flex flex-col">
      <CardHeader className="pb-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Next Workout Targets
            </CardTitle>
            <CardDescription className="mt-1">
              {suggestedDayName ? (
                <>
                  Next in rotation: <strong>{suggestedDayName}</strong>
                  {suggestedDayFocus ? ` · ${suggestedDayFocus}` : ""}
                  {targets.length > 0 && (
                    <span className="text-muted-foreground">
                      {" "}
                      · {targets.length} exercise{targets.length !== 1 ? "s" : ""}
                    </span>
                  )}
                </>
              ) : (
                "Progression by type — compound, isolation, or calisthenic"
              )}
            </CardDescription>
          </div>
          <Link
            href="/workout"
            className={cn(
              buttonVariants({ variant: "outline", size: "sm" }),
              "h-9 shrink-0"
            )}
          >
            Start Workout
            <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
          </Link>
        </div>
      </CardHeader>
      <CardContent>
        {targets.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            {suggestedDayName
              ? `No history yet for exercises on ${suggestedDayName}. Log a session to get targets.`
              : "Log workouts to get personalized targets for your next session."}
          </p>
        ) : (
          <>
            <LazyScrollList
              items={targets}
              getKey={(item) => item.exerciseId}
              maxHeight="min(50vh,520px)"
              initialCount={6}
              renderItem={(item) => {
                const styles = progressPhaseStyles(item.trajectory.phase);
                const trajectory = item.trajectory;
                const prescription = formatTargetPrescription(
                  trajectory.suggestedWeight,
                  trajectory.suggestedReps,
                  trajectory.exerciseType,
                  unit
                );

                return (
                  <div className={cn("rounded-lg border px-3 py-3", styles.card)}>
                    <div className="flex items-start gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="font-medium leading-snug">{item.exerciseName}</p>
                        <ExerciseMetaBadges
                          exerciseType={trajectory.exerciseType}
                          category={item.category}
                          className="mt-1"
                        />
                        <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                          Last heaviest{" "}
                          {formatHeaviestPrescription(
                            item.lastWeight,
                            item.lastReps,
                            trajectory.exerciseType,
                            unit
                          )}
                          <span className="mx-1">·</span>
                          {item.lastLogDate}
                        </p>
                      </div>
                      <ExerciseHistoryLink
                        exerciseId={item.exerciseId}
                        name={item.exerciseName}
                        category={item.category}
                        className="h-8 w-8 shrink-0"
                      />
                      <div className="shrink-0 text-right">
                        <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                          Target
                        </p>
                        <p className="max-w-[11rem] text-right text-sm font-semibold leading-snug tabular-nums">
                          {prescription}
                        </p>
                      </div>
                    </div>
                    <div className="mt-2 space-y-2">
                      <span
                        className={cn(
                          "inline-flex rounded-full px-2 py-0.5 text-xs font-medium",
                          styles.badge
                        )}
                      >
                        {trajectory.shortLabel}
                      </span>
                      <p className="text-xs leading-relaxed text-muted-foreground">
                        {formatTrajectoryNextAction(trajectory, unit)}
                      </p>
                    </div>
                  </div>
                );
              }}
            />
            {untrackedCount > 0 && (
              <p className="mt-3 text-xs text-muted-foreground">
                + {untrackedCount} exercise{untrackedCount !== 1 ? "s" : ""} on this day with no
                history yet — pick a starting weight in pre-flight.
              </p>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
