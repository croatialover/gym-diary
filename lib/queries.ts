import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";
import type { WorkoutLogWithExercise } from "@/lib/types";

export async function fetchUserWorkoutLogs(
  supabase: SupabaseClient<Database>,
  userId: string
): Promise<WorkoutLogWithExercise[]> {
  const { data } = await supabase
    .from("workout_logs")
    .select("*, exercises(name, category, exercise_type)")
    .eq("user_id", userId)
    .order("date", { ascending: false })
    .order("created_at", { ascending: false });

  return (data ?? []) as WorkoutLogWithExercise[];
}
