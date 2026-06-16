import Link from "next/link";
import { redirect } from "next/navigation";
import { getActivePlan, listUserPlans } from "@/app/actions/plan";
import { PageGuidance } from "@/components/onboarding/page-guidance";
import { PlanBuilder } from "@/components/plan/plan-builder";
import { PlanManager } from "@/components/plan/plan-manager";
import { PlanWelcome } from "@/components/plan/plan-welcome";
import { buttonVariants } from "@/components/ui/button";
import { createClient } from "@/utils/supabase/server";
import { buildExerciseMaxMap } from "@/lib/workout-analytics";
import { fetchUserWorkoutLogs } from "@/lib/queries";
import type { Exercise } from "@/lib/types";
import { cn } from "@/lib/utils";

export default async function PlanPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [plan, plans, exercisesResult, profileResult, logs] = await Promise.all([
    getActivePlan(),
    listUserPlans(),
    supabase.from("exercises").select("*").eq("user_id", user.id).order("name"),
    supabase
      .from("profiles")
      .select("guidance_completed")
      .eq("id", user.id)
      .maybeSingle(),
    fetchUserWorkoutLogs(supabase, user.id),
  ]);

  const exercises = (exercisesResult.data ?? []) as Exercise[];
  const exerciseMaxMap = buildExerciseMaxMap(logs);

  if (!plan) {
    return (
      <div className="space-y-4">
        <PlanWelcome />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-bold tracking-tight">Training Plan</h2>
            <p className="text-sm text-muted-foreground">
              Fully flexible — name days however you want, no calendar lock-in.
            </p>
          </div>
          <Link
            href="/exercises"
            className={cn(buttonVariants({ variant: "outline", size: "sm" }), "h-10 shrink-0")}
          >
            Manage Stockpile
          </Link>
        </div>
        <PlanManager
          plans={plans}
          activePlanId={plan.id}
          activePlanName={plan.name}
        />
      </div>

      <PlanBuilder plan={plan} exercises={exercises} exerciseMaxMap={exerciseMaxMap} />
      <PageGuidance
        page="plan"
        completedPages={profileResult.data?.guidance_completed ?? []}
      />
    </div>
  );
}
