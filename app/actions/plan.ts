"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/utils/supabase/server";
import { STARTER_EXERCISES } from "@/lib/starter-plan";
import type { TrainingPlanFull } from "@/lib/workout-plan-types";

function revalidatePlan() {
  revalidatePath("/plan");
  revalidatePath("/dashboard");
  revalidatePath("/workout");
  revalidatePath("/exercises");
}

const PLAN_SELECT = `
  *,
  plan_days (
    *,
    plan_day_exercises (
      *,
      exercises ( id, name, category, exercise_type )
    )
  )
`;

export async function listUserPlans() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];

  const { data } = await supabase
    .from("training_plans")
    .select("id, name, is_active, updated_at")
    .eq("user_id", user.id)
    .order("updated_at", { ascending: false });

  return data ?? [];
}

export async function createTrainingPlan(
  name: string,
  options?: { seedStarterExercises?: boolean }
) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const { data, error } = await supabase
    .from("training_plans")
    .insert({ user_id: user.id, name, is_active: false })
    .select("*")
    .single();

  if (error) return { error: error.message };

  const { data: insertedDays, error: daysError } = await supabase
    .from("plan_days")
    .insert(DEFAULT_DAYS.map((d) => ({ ...d, plan_id: data.id })))
    .select("id, sort_order");

  if (daysError) {
    await supabase.from("training_plans").delete().eq("id", data.id).eq("user_id", user.id);
    return { error: daysError.message };
  }

  if (options?.seedStarterExercises && insertedDays?.length) {
    const dayBySort = [...insertedDays].sort((a, b) => a.sort_order - b.sort_order);
    const seedError = await seedStarterExercisesForPlan(supabase, user.id, dayBySort);
    if (seedError) {
      await supabase.from("training_plans").delete().eq("id", data.id).eq("user_id", user.id);
      return { error: seedError };
    }
  }

  const { error: deactivateError } = await supabase
    .from("training_plans")
    .update({ is_active: false })
    .eq("user_id", user.id)
    .neq("id", data.id);

  if (deactivateError) {
    return { error: deactivateError.message };
  }

  const { error: activateError } = await supabase
    .from("training_plans")
    .update({ is_active: true, updated_at: new Date().toISOString() })
    .eq("id", data.id)
    .eq("user_id", user.id);

  if (activateError) return { error: activateError.message };

  revalidatePlan();
  return { success: true, planId: data.id };
}

async function seedStarterExercisesForPlan(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  planDays: { id: string; sort_order: number }[]
): Promise<string | undefined> {
  const sortedDays = [...planDays].sort((a, b) => a.sort_order - b.sort_order);

  for (const def of STARTER_EXERCISES) {
    const planDayId = sortedDays[def.dayIndex]?.id;
    if (!planDayId) continue;

    const { data: exercise, error: exerciseError } = await supabase
      .from("exercises")
      .insert({
        user_id: userId,
        name: def.name,
        category: def.category,
        exercise_type: def.exercise_type,
      })
      .select("id")
      .single();

    if (exerciseError) {
      if (exerciseError.code === "23505") {
        const { data: existing } = await supabase
          .from("exercises")
          .select("id")
          .eq("user_id", userId)
          .eq("name", def.name)
          .maybeSingle();

        if (!existing) return exerciseError.message;

        const { error: linkError } = await supabase.from("plan_day_exercises").insert({
          plan_day_id: planDayId,
          exercise_id: existing.id,
          sort_order: def.sortOrder,
        });
        if (linkError && linkError.code !== "23505") return linkError.message;
        continue;
      }
      return exerciseError.message;
    }

    const { error: linkError } = await supabase.from("plan_day_exercises").insert({
      plan_day_id: planDayId,
      exercise_id: exercise.id,
      sort_order: def.sortOrder,
    });

    if (linkError && linkError.code !== "23505") return linkError.message;
  }

  return undefined;
}

export async function setActivePlan(planId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const { error: activateError } = await supabase
    .from("training_plans")
    .update({ is_active: true, updated_at: new Date().toISOString() })
    .eq("id", planId)
    .eq("user_id", user.id);

  if (activateError) return { error: activateError.message };

  const { error: deactivateError } = await supabase
    .from("training_plans")
    .update({ is_active: false })
    .eq("user_id", user.id)
    .neq("id", planId);

  if (deactivateError) return { error: deactivateError.message };
  revalidatePlan();
  return { success: true };
}

export async function getPlanById(planId: string): Promise<TrainingPlanFull | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("training_plans")
    .select(PLAN_SELECT)
    .eq("id", planId)
    .single();
  return data ? sortPlan(data as TrainingPlanFull) : null;
}

const DEFAULT_DAYS = [
  { name: "Day 1 — Push", focus_muscles: "Chest, Shoulders, Triceps", sort_order: 0 },
  { name: "Day 2 — Pull", focus_muscles: "Back, Biceps", sort_order: 1 },
  { name: "Day 3 — Legs", focus_muscles: "Quads, Hamstrings, Glutes", sort_order: 2 },
];

export async function getActivePlan(): Promise<TrainingPlanFull | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: existing } = await supabase
    .from("training_plans")
    .select(PLAN_SELECT)
    .eq("user_id", user.id)
    .eq("is_active", true)
    .maybeSingle();

  if (existing) {
    return sortPlan(existing as TrainingPlanFull);
  }

  return null;
}

export async function getUserPlansFull(): Promise<TrainingPlanFull[]> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];

  const { data } = await supabase
    .from("training_plans")
    .select(PLAN_SELECT)
    .eq("user_id", user.id)
    .order("updated_at", { ascending: false });

  return (data ?? []).map((row) => sortPlan(row as TrainingPlanFull));
}

/** @deprecated Use getActivePlan — plans are created explicitly by the user. */
export async function getOrCreateActivePlan(): Promise<TrainingPlanFull | null> {
  return getActivePlan();
}

function sortPlan(plan: TrainingPlanFull): TrainingPlanFull {
  return {
    ...plan,
    plan_days: [...plan.plan_days]
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((day) => ({
        ...day,
        plan_day_exercises: [...day.plan_day_exercises].sort(
          (a, b) => a.sort_order - b.sort_order
        ),
      })),
  };
}

export async function updatePlanName(planId: string, name: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const trimmed = name.trim();
  if (!trimmed) return { error: "Plan name is required" };

  const { error } = await supabase
    .from("training_plans")
    .update({ name: trimmed, updated_at: new Date().toISOString() })
    .eq("id", planId)
    .eq("user_id", user.id);

  if (error) return { error: error.message };
  revalidatePlan();
  return { success: true };
}

export async function deleteTrainingPlan(planId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const { data: plan } = await supabase
    .from("training_plans")
    .select("id, is_active")
    .eq("id", planId)
    .eq("user_id", user.id)
    .single();

  if (!plan) return { error: "Plan not found" };

  const { error } = await supabase
    .from("training_plans")
    .delete()
    .eq("id", planId)
    .eq("user_id", user.id);

  if (error) return { error: error.message };

  const { data: remaining } = await supabase
    .from("training_plans")
    .select("id")
    .eq("user_id", user.id)
    .order("updated_at", { ascending: false })
    .limit(1);

  if (remaining && remaining.length > 0) {
    if (plan.is_active) {
      await supabase
        .from("training_plans")
        .update({ is_active: true, updated_at: new Date().toISOString() })
        .eq("id", remaining[0].id);
    }
  }

  revalidatePlan();
  return { success: true };
}

export async function createPlanDay(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const planId = formData.get("plan_id") as string;
  const name = (formData.get("name") as string)?.trim();
  const focus_muscles = (formData.get("focus_muscles") as string)?.trim() || "";

  if (!planId || !name) return { error: "Day name is required" };

  const { data: days } = await supabase
    .from("plan_days")
    .select("sort_order")
    .eq("plan_id", planId)
    .order("sort_order", { ascending: false })
    .limit(1);

  const sort_order = (days?.[0]?.sort_order ?? -1) + 1;

  const { error } = await supabase.from("plan_days").insert({
    plan_id: planId,
    name,
    focus_muscles,
    sort_order,
  });

  if (error) return { error: error.message };
  revalidatePlan();
  return { success: true };
}

export async function updatePlanDay(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const id = formData.get("id") as string;
  const name = (formData.get("name") as string)?.trim();
  const focus_muscles = (formData.get("focus_muscles") as string)?.trim() || "";

  if (!id || !name) return { error: "Invalid day data" };

  const { error } = await supabase
    .from("plan_days")
    .update({ name, focus_muscles })
    .eq("id", id);

  if (error) return { error: error.message };
  revalidatePlan();
  return { success: true };
}

export async function deletePlanDay(planDayId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const { error } = await supabase.from("plan_days").delete().eq("id", planDayId);
  if (error) return { error: error.message };
  revalidatePlan();
  return { success: true };
}

export async function addExerciseToDay(planDayId: string, exerciseId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const { data: existing } = await supabase
    .from("plan_day_exercises")
    .select("sort_order")
    .eq("plan_day_id", planDayId)
    .order("sort_order", { ascending: false })
    .limit(1);

  const sort_order = (existing?.[0]?.sort_order ?? -1) + 1;

  const { error } = await supabase.from("plan_day_exercises").insert({
    plan_day_id: planDayId,
    exercise_id: exerciseId,
    sort_order,
  });

  if (error) {
    if (error.code === "23505") return { error: "Exercise already on this day" };
    return { error: error.message };
  }

  revalidatePlan();
  return { success: true };
}

export async function removeExerciseFromDay(planDayExerciseId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const { error } = await supabase
    .from("plan_day_exercises")
    .delete()
    .eq("id", planDayExerciseId);

  if (error) return { error: error.message };
  revalidatePlan();
  return { success: true };
}

export async function reorderDayExercises(
  planDayId: string,
  orderedIds: string[]
) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const results = await Promise.all(
    orderedIds.map((id, index) =>
      supabase
        .from("plan_day_exercises")
        .update({ sort_order: index })
        .eq("id", id)
        .eq("plan_day_id", planDayId)
    )
  );

  const failed = results.find((result) => result.error);
  if (failed?.error) return { error: failed.error.message };

  revalidatePlan();
  return { success: true };
}
