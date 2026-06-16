import Link from "next/link";
import { CalendarDays, Dumbbell, Play } from "lucide-react";
import { CurrentMaximums } from "@/components/dashboard/current-maximums";
import { InsightsPanel } from "@/components/dashboard/insights-panel";
import { NextWorkoutTargets } from "@/components/dashboard/next-workout-targets";
import { ProgressStrip } from "@/components/dashboard/progress-strip";
import { SessionActivity } from "@/components/dashboard/session-activity";
import { buttonVariants } from "@/components/ui/button";
import {
  buildExerciseProgressItems,
  buildWeeklyProgressPulse,
} from "@/lib/progress-analytics";
import {
  buildExerciseMaximums,
  buildPlanDayTargets,
} from "@/lib/workout-analytics";
import { getActivePlan } from "@/app/actions/plan";
import { listWorkoutSessionHistory } from "@/app/actions/workout-session";
import { createClient } from "@/utils/supabase/server";
import type { Exercise, Profile, WorkoutLogWithExercise } from "@/lib/types";
import { cn } from "@/lib/utils";

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [profileResult, exercisesResult, logsResult, plan, sessionHistory] =
    await Promise.all([
      supabase.from("profiles").select("*").eq("id", user!.id).single(),
      supabase
        .from("exercises")
        .select("*")
        .eq("user_id", user!.id)
        .order("name"),
      supabase
        .from("workout_logs")
        .select("*, exercises(name, category, exercise_type)")
        .eq("user_id", user!.id)
        .order("date", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(300),
      getActivePlan(),
      listWorkoutSessionHistory(30),
    ]);

  const profile = (profileResult.data ?? {
    display_name: "",
  }) as Profile;

  const exercises = (exercisesResult.data ?? []) as Exercise[];
  const logs = (logsResult.data ?? []) as WorkoutLogWithExercise[];

  const maximums = buildExerciseMaximums(logs);
  const completedSessions = sessionHistory.map((session) => ({
    planDayId: session.planDayId,
    planDayName: session.planDayName,
    finishedAt: session.finishedAt,
  }));
  const { suggestedDay, targets, untrackedCount } = buildPlanDayTargets(
    plan,
    logs,
    completedSessions
  );

  const exerciseProgress = buildExerciseProgressItems(logs, { limit: 6 });
  const progressPulse = buildWeeklyProgressPulse(
    logs,
    exercises.length,
    exerciseProgress
  );

  const insightsStats = {
    exerciseCount: progressPulse.exerciseCount,
    sessionsThisWeek: progressPulse.sessionsThisWeek,
    totalVolumeThisWeek: progressPulse.volumeThisWeek,
  };

  return (
    <div className="space-y-8 pb-2">
      <section>
        <h2 className="text-xl font-bold tracking-tight">
          {profile.display_name?.trim()
            ? `Hi, ${profile.display_name.trim()}`
            : "Home"}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Weekly pulse, next-session targets, and your workout history.
        </p>
      </section>

      <section className="grid gap-3 sm:grid-cols-3">
        <QuickAction
          href="/plan"
          icon={CalendarDays}
          title="Training Plan"
          description={plan ? plan.name : "Create your plan"}
        />
        <QuickAction
          href="/exercises"
          icon={Dumbbell}
          title="Stockpile"
          description={`${exercises.length} exercises`}
        />
        <QuickAction
          href="/workout"
          icon={Play}
          title="Start Workout"
          description="Pre-flight & log sets"
        />
      </section>

      <section>
        <ProgressStrip pulse={progressPulse} exercises={exerciseProgress} />
      </section>

      <section className="grid gap-4 lg:grid-cols-12 lg:items-start">
        <div className="lg:col-span-7">
          <NextWorkoutTargets
            targets={targets}
            suggestedDayName={suggestedDay?.name}
            suggestedDayFocus={suggestedDay?.focus_muscles}
            untrackedCount={untrackedCount}
          />
        </div>
        <div className="lg:col-span-5">
          <InsightsPanel
            targets={targets}
            stats={insightsStats}
            suggestedDay={suggestedDay}
            logs={logs}
            hasPlan={!!plan}
          />
        </div>
      </section>

      <section>
        <CurrentMaximums maximums={maximums} />
      </section>

      <section>
        <SessionActivity sessions={sessionHistory} />
      </section>
    </div>
  );
}

function QuickAction({
  href,
  icon: Icon,
  title,
  description,
}: {
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        buttonVariants({ variant: "outline" }),
        "h-auto flex-col items-start gap-1 p-4 text-left"
      )}
    >
      <Icon className="h-5 w-5 text-primary" />
      <span className="font-semibold">{title}</span>
      <span className="text-xs font-normal text-muted-foreground">
        {description}
      </span>
    </Link>
  );
}
