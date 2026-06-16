"use server";

import { revalidatePath } from "next/cache";
import { parseExerciseType } from "@/lib/exercise-types";
import { createClient } from "@/utils/supabase/server";

function revalidateExercisePaths() {
  revalidatePath("/exercises");
  revalidatePath("/plan");
  revalidatePath("/dashboard");
  revalidatePath("/workout");
}

export async function createExercise(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const name = (formData.get("name") as string)?.trim();
  const category = (formData.get("category") as string)?.trim() || "";
  const notes = (formData.get("notes") as string)?.trim() || null;
  const exerciseType = parseExerciseType(formData.get("exercise_type"));

  if (!name) return { error: "Exercise name is required" };
  if (!exerciseType) return { error: "Exercise type is required" };

  const { data, error } = await supabase
    .from("exercises")
    .insert({ user_id: user.id, name, category, notes, exercise_type: exerciseType })
    .select("*")
    .single();

  if (error) return { error: error.message };

  revalidateExercisePaths();
  return { success: true, exercise: data };
}

export async function updateExercise(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const id = formData.get("id") as string;
  const name = (formData.get("name") as string)?.trim();
  const category = (formData.get("category") as string)?.trim() || "";
  const notes = (formData.get("notes") as string)?.trim() || null;
  const exerciseType = parseExerciseType(formData.get("exercise_type"));

  if (!id || !name) return { error: "Invalid exercise data" };
  if (!exerciseType) return { error: "Exercise type is required" };

  const { error } = await supabase
    .from("exercises")
    .update({ name, category, notes, exercise_type: exerciseType })
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) return { error: error.message };

  revalidateExercisePaths();
  return { success: true };
}

export async function listUserExercises() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const { data, error } = await supabase
    .from("exercises")
    .select("*")
    .eq("user_id", user.id)
    .order("name");

  if (error) return { error: error.message };
  return { exercises: data ?? [] };
}

export async function deleteExercise(exerciseId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const { error } = await supabase
    .from("exercises")
    .delete()
    .eq("id", exerciseId)
    .eq("user_id", user.id);

  if (error) return { error: error.message };

  revalidateExercisePaths();
  return { success: true };
}
