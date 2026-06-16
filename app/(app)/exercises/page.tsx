import { redirect } from "next/navigation";
import { ExerciseStockpile } from "@/components/exercises/exercise-stockpile";
import { buildExerciseMaxMap } from "@/lib/workout-analytics";
import { fetchUserWorkoutLogs } from "@/lib/queries";
import { createClient } from "@/utils/supabase/server";
import type { Exercise } from "@/lib/types";

export default async function ExercisesPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const [exercisesResult, logs] = await Promise.all([
    supabase.from("exercises").select("*").eq("user_id", user.id).order("name"),
    fetchUserWorkoutLogs(supabase, user.id),
  ]);

  const exerciseMaxMap = buildExerciseMaxMap(logs);

  return (
    <ExerciseStockpile
      exercises={(exercisesResult.data ?? []) as Exercise[]}
      exerciseMaxMap={exerciseMaxMap}
    />
  );
}
