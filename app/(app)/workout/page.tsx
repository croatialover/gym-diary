import Link from "next/link";
import { redirect } from "next/navigation";
import {
  getActiveWorkoutSession,
  listWorkoutSessionHistory,
} from "@/app/actions/workout-session";
import { getUserPlansFull } from "@/app/actions/plan";
import { WorkoutFlow } from "@/components/workout/workout-flow";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { createClient } from "@/utils/supabase/server";
import { buildExerciseMaxMap } from "@/lib/workout-analytics";
import { fetchUserWorkoutLogs } from "@/lib/queries";
import type { Exercise } from "@/lib/types";
import { cn } from "@/lib/utils";

export default async function WorkoutPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [plans, exercisesResult, logs, initialActiveSession, historySessions] =
    await Promise.all([
      getUserPlansFull(),
      supabase.from("exercises").select("*").eq("user_id", user.id).order("name"),
      fetchUserWorkoutLogs(supabase, user.id),
      getActiveWorkoutSession(),
      listWorkoutSessionHistory(),
    ]);

  const exerciseMaxMap = buildExerciseMaxMap(logs);

  if (plans.length === 0) {
    return (
      <div className="mx-auto flex min-h-[calc(100dvh-9rem)] w-full max-w-lg flex-col items-center justify-center">
        <Card className="w-full">
          <CardHeader>
            <CardTitle>Workout</CardTitle>
            <CardDescription>
              Set up your training plan first, then come back to start a session.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link
              href="/plan"
              className={cn(buttonVariants({ size: "lg" }), "h-12 w-full")}
            >
              Go to Training Plan
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-lg">
      <WorkoutFlow
        plans={plans}
        exercises={(exercisesResult.data ?? []) as Exercise[]}
        exerciseMaxMap={exerciseMaxMap}
        initialActiveSession={initialActiveSession}
        historySessions={historySessions}
      />
    </div>
  );
}
