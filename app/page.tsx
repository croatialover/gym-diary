import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Dumbbell, LineChart, Target } from "lucide-react";
import { getActiveWorkoutSession } from "@/app/actions/workout-session";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { createClient } from "@/utils/supabase/server";

export default async function HomePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    const activeWorkout = await getActiveWorkoutSession();
    redirect(activeWorkout ? "/workout" : "/dashboard");
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <div className="flex items-center gap-2">
            <Dumbbell className="h-6 w-6" />
            <span className="text-lg font-semibold">Gym Diary</span>
          </div>
          <div className="flex gap-2">
            <Link
              href="/login"
              className={cn(buttonVariants({ variant: "ghost" }))}
            >
              Sign In
            </Link>
            <Link href="/signup" className={cn(buttonVariants())}>
              Get Started
            </Link>
          </div>
        </div>
      </header>

      <main className="flex flex-1 flex-col items-center justify-center px-4 py-16 text-center">
        <div className="mx-auto max-w-2xl space-y-6">
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
            Your personal gym diary &amp; performance tracker
          </h1>
          <p className="text-lg text-muted-foreground">
            Log sets, calculate estimated 1RM, get progressive overload targets,
            and track your training history — all in one clean dashboard.
          </p>
          <Link
            href="/signup"
            className={cn(buttonVariants({ size: "lg" }))}
          >
            Start tracking
            <ArrowRight className="ml-2 h-4 w-4" />
          </Link>
        </div>

        <div className="mx-auto mt-20 grid max-w-4xl gap-6 sm:grid-cols-3">
          <Feature
            icon={Dumbbell}
            title="Log Workouts"
            description="Record weight, reps, and date for every set on mobile-friendly forms."
          />
          <Feature
            icon={LineChart}
            title="Track Maximums"
            description="See historical max weight and Epley-estimated 1RM for each exercise."
          />
          <Feature
            icon={Target}
            title="Smart Targets"
            description="Automatic progressive overload suggestions for your next session."
          />
        </div>
      </main>
    </div>
  );
}

function Feature({
  icon: Icon,
  title,
  description,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
}) {
  return (
    <div className="rounded-xl border bg-card p-6 text-left">
      <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
        <Icon className="h-5 w-5 text-primary" />
      </div>
      <h3 className="font-semibold">{title}</h3>
      <p className="mt-1 text-sm text-muted-foreground">{description}</p>
    </div>
  );
}
