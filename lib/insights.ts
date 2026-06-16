import { calculateEstimated1RM } from "@/lib/calculations";
import { formatEstimated1rm } from "@/lib/load-display";
import { formatTrajectoryNextAction } from "@/lib/progression-trajectory";
import type { DashboardStats, Insight, NextWorkoutTarget } from "@/lib/types";
import type { PlanDayWithExercises } from "@/lib/workout-plan-types";
import { countRecentPRs } from "@/lib/workout-analytics";
import type { WorkoutLogWithExercise } from "@/lib/types";
import type { WeightUnit } from "@/lib/weight-units";

export interface GenerateInsightsInput {
  targets: NextWorkoutTarget[];
  stats: DashboardStats;
  suggestedDay: PlanDayWithExercises | null;
  logs: WorkoutLogWithExercise[];
  hasPlan: boolean;
  unit?: WeightUnit;
}

export function generateInsights({
  targets,
  stats,
  suggestedDay,
  logs,
  hasPlan,
  unit = "kg",
}: GenerateInsightsInput): Insight[] {
  const insights: Insight[] = [];
  const readyCount = targets.filter((t) => t.readyToProgress).length;

  if (suggestedDay && readyCount > 0) {
    insights.push({
      id: "day-overload",
      type: "overload",
      message: `${readyCount} exercise${readyCount !== 1 ? "s" : ""} on ${suggestedDay.name} ${readyCount !== 1 ? "are" : "is"} ready for a weight bump — check targets below.`,
    });
  } else if (targets.some((t) => t.trajectory.phase === "progress_weight")) {
    for (const target of targets
      .filter((t) => t.trajectory.phase === "progress_weight")
      .slice(0, 2)) {
      insights.push({
        id: `overload-${target.exerciseId}`,
        type: "overload",
        message: `${target.exerciseName}: ${formatTrajectoryNextAction(target.trajectory, unit)}`,
      });
    }
  } else if (targets.some((t) => t.trajectory.phase === "confirm")) {
    const confirming = targets.filter((t) => t.trajectory.phase === "confirm");
    insights.push({
      id: "confirm-strength",
      type: "info",
      message: `${confirming.length} exercise${confirming.length !== 1 ? "s are" : " is"} one strong session away from a weight increase.`,
    });
  }

  const prs = countRecentPRs(logs);
  for (const pr of prs.slice(0, 2)) {
    insights.push({
      id: `pr-${pr.exerciseName}-${pr.estimated1rm}`,
      type: "info",
      message: `New estimated 1RM on ${pr.exerciseName}: ${formatEstimated1rm(pr.estimated1rm, unit)} this week.`,
    });
  }

  if (stats.sessionsThisWeek >= 3) {
    insights.push({
      id: "consistency",
      type: "info",
      message: `${stats.sessionsThisWeek} training days logged this week — solid consistency.`,
    });
  } else if (stats.sessionsThisWeek === 0 && logs.length > 0) {
    insights.push({
      id: "no-session-week",
      type: "info",
      message: "No sessions logged yet this week. Start Workout when you're ready.",
    });
  }

  if (!hasPlan) {
    insights.push({
      id: "no-plan",
      type: "info",
      message: "Create a training plan to get day-specific targets on your dashboard.",
    });
  }

  if (insights.length === 0) {
    insights.push({
      id: "welcome",
      type: "info",
      message: "Log your first workout to unlock personalized targets and insights.",
    });
  }

  return insights.slice(0, 6);
}

export { calculateEstimated1RM };
