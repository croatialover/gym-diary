"use client";

import { ArrowUpRight, Dumbbell, TrendingUp, Weight } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { DeltaLabel, StaticDeltaLabel } from "@/components/dashboard/delta-label";
import { formatVolume } from "@/lib/dashboard-stats";
import { formatHeaviestPrescription } from "@/lib/load-display";
import { useWeightUnit } from "@/components/providers/weight-unit-provider";
import {
  formatExerciseDeltaLabel,
  type ExerciseProgressItem,
  type WeeklyProgressPulse,
} from "@/lib/progress-analytics";
import { ExerciseHistoryLink } from "@/components/exercises/exercise-history-link";
import { ExerciseTypeBadge } from "@/components/exercises/exercise-badges";
import { cn } from "@/lib/utils";

interface ProgressStripProps {
  pulse: WeeklyProgressPulse;
  exercises: ExerciseProgressItem[];
}

const trendStyles = {
  up: "border-emerald-500/30 bg-emerald-500/[0.07]",
  down: "border-rose-500/20 bg-rose-500/[0.05]",
  flat: "border-border bg-muted/20",
  new: "border-sky-500/25 bg-sky-500/[0.07]",
} as const;

function PulseMetric({
  label,
  value,
  delta,
  deltaLabel,
  icon: Icon,
  positiveIsGood = true,
}: {
  label: string;
  value: string;
  delta: number | null;
  deltaLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  positiveIsGood?: boolean;
}) {
  return (
    <div className="rounded-xl border bg-background/80 p-3 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-muted-foreground">{label}</p>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </div>
      <p className="mt-1 text-2xl font-bold tabular-nums tracking-tight">{value}</p>
      <div className="mt-2">
        {delta == null ? (
          <StaticDeltaLabel text={deltaLabel} tone="neutral" />
        ) : (
          <DeltaLabel
            value={delta}
            label={deltaLabel}
            positiveIsGood={positiveIsGood}
          />
        )}
      </div>
    </div>
  );
}

function formatVolumeDelta(deltaKg: number, unit: "kg" | "lb"): string {
  const sign = deltaKg >= 0 ? "+" : "-";
  return `${sign}${formatVolume(Math.abs(deltaKg), unit)} vs 4 wk avg`;
}

function liftTrendSummary(
  pulse: WeeklyProgressPulse,
  trackedCount: number
): { value: string; delta: number | null; deltaLabel: string } {
  if (trackedCount === 0) {
    return { value: "0", delta: null, deltaLabel: "Log a workout to start" };
  }

  if (pulse.trendingUp > 0) {
    return {
      value: trackedCount.toString(),
      delta: pulse.trendingUp,
      deltaLabel: `${pulse.trendingUp} up vs 4 wk ago`,
    };
  }

  if (pulse.trendingNew === trackedCount) {
    return {
      value: trackedCount.toString(),
      delta: null,
      deltaLabel: "Building baseline — check back in a few weeks",
    };
  }

  const parts: string[] = [];
  if (pulse.trendingNew > 0) parts.push(`${pulse.trendingNew} new`);
  if (pulse.flat > 0) parts.push(`${pulse.flat} flat`);
  if (pulse.trendingDown > 0) parts.push(`${pulse.trendingDown} down`);

  return {
    value: trackedCount.toString(),
    delta: null,
    deltaLabel: parts.join(" · ") || "Tracking your lifts",
  };
}

export function ProgressStrip({ pulse, exercises }: ProgressStripProps) {
  const { unit } = useWeightUnit();
  const hasLiftData = exercises.length > 0;
  const liftTrend = liftTrendSummary(pulse, exercises.length);

  const volumeDeltaLabel =
    pulse.volumeThisWeek === 0
      ? "No volume yet"
      : pulse.volumeFourWeekAvg === 0
        ? "First weeks of data"
        : formatVolumeDelta(pulse.volumeDeltaVsAvg, unit);

  return (
    <Card className="overflow-hidden border-primary/10 bg-gradient-to-br from-primary/[0.04] via-background to-background">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2 text-lg">
              <TrendingUp className="h-5 w-5 text-primary" />
              Your progress
            </CardTitle>
            <CardDescription className="mt-1">
              Weekly training pulse and how your lifts compare to four weeks ago.
            </CardDescription>
          </div>
          {pulse.trendingUp > 0 && (
            <div className="hidden shrink-0 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-400 sm:inline-flex sm:items-center sm:gap-1">
              <ArrowUpRight className="h-3.5 w-3.5" />
              {pulse.trendingUp} lift{pulse.trendingUp !== 1 ? "s" : ""} up
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <PulseMetric
            label="Workouts this week"
            value={pulse.sessionsThisWeek.toString()}
            delta={
              pulse.sessionsLastWeek === 0 && pulse.sessionsThisWeek === 0
                ? null
                : pulse.sessionsDelta
            }
            deltaLabel={
              pulse.sessionsLastWeek === 0
                ? pulse.sessionsThisWeek > 0
                  ? "First week logged"
                  : "No sessions yet"
                : `${pulse.sessionsDelta >= 0 ? "+" : ""}${pulse.sessionsDelta} vs last week`
            }
            icon={Dumbbell}
          />
          <PulseMetric
            label="Volume this week"
            value={formatVolume(pulse.volumeThisWeek, unit)}
            delta={
              pulse.volumeThisWeek === 0 || pulse.volumeFourWeekAvg === 0
                ? null
                : pulse.volumeDeltaVsAvg
            }
            deltaLabel={volumeDeltaLabel}
            icon={Weight}
          />
          <PulseMetric
            label="Lifts tracked"
            value={liftTrend.value}
            delta={liftTrend.delta}
            deltaLabel={liftTrend.deltaLabel}
            icon={TrendingUp}
          />
        </div>

        {hasLiftData ? (
          <div className="space-y-2">
            <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
              Top movers · 4 weeks
            </p>
            <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
              {exercises.map((item) => (
                <div
                  key={item.exerciseId}
                  className={cn(
                    "min-w-[9.5rem] shrink-0 rounded-xl border px-3 py-3",
                    trendStyles[item.trend]
                  )}
                >
                  <div className="flex items-start justify-between gap-1">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold leading-snug">
                        {item.exerciseName}
                      </p>
                      <ExerciseTypeBadge
                        exerciseType={item.exerciseType}
                        className="mt-1"
                      />
                    </div>
                    <ExerciseHistoryLink
                      exerciseId={item.exerciseId}
                      name={item.exerciseName}
                      className="h-7 w-7 -mr-1"
                    />
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                    {formatHeaviestPrescription(
                      item.currentWeight,
                      item.currentReps,
                      item.exerciseType,
                      unit
                    )}
                  </p>
                  <div className="mt-2">
                    {item.trend === "new" ? (
                      <StaticDeltaLabel text={formatExerciseDeltaLabel(item, unit)} tone="new" />
                    ) : item.trend === "flat" ? (
                      <StaticDeltaLabel text={formatExerciseDeltaLabel(item, unit)} tone="neutral" />
                    ) : (
                      <DeltaLabel
                        value={item.weightDelta ?? item.e1rmDelta}
                        label={formatExerciseDeltaLabel(item, unit)}
                        positiveIsGood
                      />
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <p className="rounded-xl border border-dashed bg-muted/10 px-4 py-6 text-center text-sm text-muted-foreground">
            Finish a workout to see lift trends — we compare your latest top set to four weeks ago.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
