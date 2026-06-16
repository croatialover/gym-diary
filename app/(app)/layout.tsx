import { redirect } from "next/navigation";
import { getActiveWorkoutSession } from "@/app/actions/workout-session";
import { BottomNav } from "@/components/layout/bottom-nav";
import { AppHeader } from "@/components/layout/app-header";
import { AppClientShell } from "@/components/layout/app-client-shell";
import { WeightUnitProvider } from "@/components/providers/weight-unit-provider";
import { AppPageGuidance } from "@/components/onboarding/page-guidance";
import { ActiveWorkoutBanner } from "@/components/workout/active-workout-banner";
import { createClient } from "@/utils/supabase/server";

export default async function AppShellLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [profileResult, activeSession] = await Promise.all([
    supabase
      .from("profiles")
      .select("display_name, guidance_completed, weight_unit")
      .eq("id", user.id)
      .maybeSingle(),
    getActiveWorkoutSession(),
  ]);

  const profile = profileResult.data;
  const hasActiveWorkout = activeSession != null;

  return (
    <WeightUnitProvider initialUnit={profile?.weight_unit}>
      <div className="flex min-h-screen flex-col bg-muted/30 pb-20">
        <AppHeader displayName={profile?.display_name} email={user.email} />
        {hasActiveWorkout && <ActiveWorkoutBanner />}
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-4">
          <AppClientShell>{children}</AppClientShell>
        </main>
        <BottomNav hasActiveWorkout={hasActiveWorkout} />
        <AppPageGuidance completedPages={profile?.guidance_completed ?? []} />
      </div>
    </WeightUnitProvider>
  );
}
