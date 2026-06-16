"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import {
  useExerciseHistoryLoader,
  type ExerciseHistoryTarget,
} from "@/components/exercises/exercise-history-provider";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ExerciseMetaBadges } from "@/components/exercises/exercise-badges";
import { useWeightUnit } from "@/components/providers/weight-unit-provider";
import {
  formatBestWeightStat,
} from "@/lib/load-display";
import { toDisplayWeight } from "@/lib/weight-units";
import { formatWeight } from "@/lib/calculations";
import { resolveExerciseType } from "@/lib/progression-trajectory";
import { groupExerciseLogsByDate } from "@/lib/exercise-history";
import { WorkoutLogSetRow } from "@/components/workout/workout-log-set-row";
import { cn } from "@/lib/utils";

interface ExerciseHistoryDialogProps {
  target: ExerciseHistoryTarget | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ExerciseHistoryDialog({
  target,
  open,
  onOpenChange,
}: ExerciseHistoryDialogProps) {
  const router = useRouter();
  const {
    logs,
    stats,
    exerciseMeta,
    loading,
    loadingMore,
    error,
    hasMore,
    loadMore,
    reload,
  } = useExerciseHistoryLoader(target?.exerciseId, open);

  const sentinelRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const displayName = exerciseMeta?.name ?? target?.name ?? "Exercise";
  const category = exerciseMeta?.category ?? target?.category ?? "";
  const exerciseType = resolveExerciseType(exerciseMeta?.exercise_type);
  const { unit } = useWeightUnit();
  const grouped = groupExerciseLogsByDate(logs);

  useEffect(() => {
    const root = scrollRef.current;
    const sentinel = sentinelRef.current;
    if (!root || !sentinel || !open || !hasMore || loading || loadingMore) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          void loadMore();
        }
      },
      { root, rootMargin: "120px" }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [open, hasMore, loading, loadingMore, loadMore, logs.length]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[min(90dvh,640px)] flex-col gap-0 overflow-hidden p-0 sm:max-w-lg">
        <div className="shrink-0 space-y-2 border-b p-4">
          <DialogHeader>
            <DialogTitle className="pr-6">
              <span className="block leading-snug">{displayName}</span>
              <ExerciseMetaBadges
                exerciseType={exerciseType}
                category={category}
                className="mt-2"
              />
            </DialogTitle>
            <DialogDescription>
              {loading
                ? "Loading set history…"
                : stats
                  ? `${stats.totalSets} set${stats.totalSets !== 1 ? "s" : ""} logged`
                  : "All logged sets for this exercise"}
            </DialogDescription>
          </DialogHeader>

          {!loading && stats && stats.totalSets > 0 && (
            <div
              className={cn(
                "grid gap-2 text-center",
                stats.bestE1rm > 0 ? "grid-cols-3" : "grid-cols-2"
              )}
            >
              <div className="rounded-lg border bg-muted/20 px-2 py-2">
                <p className="text-sm font-bold tabular-nums">
                  {formatBestWeightStat(stats.bestWeight, exerciseType, unit)}
                </p>
                <p className="text-[10px] text-muted-foreground">Best weight</p>
              </div>
              {stats.bestE1rm > 0 && (
                <div className="rounded-lg border bg-muted/20 px-2 py-2">
                  <p className="text-sm font-bold tabular-nums">
                    {formatWeight(toDisplayWeight(stats.bestE1rm, unit))} {unit}
                  </p>
                  <p className="text-[10px] text-muted-foreground">Best e1RM</p>
                </div>
              )}
              <div className="rounded-lg border bg-muted/20 px-2 py-2">
                <p className="text-sm font-bold tabular-nums">{stats.totalSets}</p>
                <p className="text-[10px] text-muted-foreground">Total sets</p>
              </div>
            </div>
          )}
        </div>

        <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto p-4">
          {loading && (
            <div className="flex justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          )}

          {!loading && error && (
            <p className="py-8 text-center text-sm text-destructive">{error}</p>
          )}

          {!loading && !error && logs.length === 0 && (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No sets logged yet. Finish a workout with this exercise to build history.
            </p>
          )}

          {!loading && !error && grouped.length > 0 && (
            <div className="space-y-4">
              {grouped.map((group) => (
                <section key={group.date}>
                  <h3 className="mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                    {group.date}
                    <span className="ml-2 font-normal normal-case">
                      · {group.sets.length} set{group.sets.length !== 1 ? "s" : ""}
                    </span>
                  </h3>
                  <ul className="space-y-1.5">
                    {group.sets.map((set, index) => (
                      <WorkoutLogSetRow
                        key={set.id}
                        logId={set.id}
                        weight={set.weight}
                        reps={set.reps}
                        exerciseType={exerciseType}
                        indexLabel={`#${index + 1}`}
                        showE1rm={set.estimated_1rm}
                        onChanged={() => {
                          void reload();
                          router.refresh();
                        }}
                      />
                    ))}
                  </ul>
                </section>
              ))}

              <div ref={sentinelRef} className="h-1" />

              {loadingMore && (
                <div className="flex justify-center py-4">
                  <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                </div>
              )}

              {!loadingMore && hasMore && (
                <Button
                  variant="outline"
                  className="h-10 w-full"
                  onClick={() => void loadMore()}
                >
                  Load more sets
                </Button>
              )}

              {!hasMore && logs.length > 0 && (
                <p className="pt-2 text-center text-xs text-muted-foreground">
                  All {stats?.totalSets ?? logs.length} sets loaded
                </p>
              )}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
