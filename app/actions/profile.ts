"use server";

import { isWeightUnit, type WeightUnit } from "@/lib/weight-units";
import { createClient } from "@/utils/supabase/server";

export async function updateWeightUnit(unit: WeightUnit) {
  if (!isWeightUnit(unit)) {
    return { error: "Invalid weight unit" };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Not signed in" };
  }

  const { error } = await supabase
    .from("profiles")
    .update({
      weight_unit: unit,
      updated_at: new Date().toISOString(),
    })
    .eq("id", user.id);

  if (error) {
    return { error: error.message };
  }

  return { ok: true };
}
