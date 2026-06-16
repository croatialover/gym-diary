"use server";

import { revalidatePath } from "next/cache";
import type { OnboardingPage } from "@/lib/onboarding";
import { createClient } from "@/utils/supabase/server";

const VALID_PAGES: OnboardingPage[] = ["dashboard", "exercises", "plan", "workout"];

export async function markPageGuidanceSeen(page: OnboardingPage) {
  if (!VALID_PAGES.includes(page)) {
    return { error: "Invalid page" };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Not signed in" };
  }

  const { data: profile, error: fetchError } = await supabase
    .from("profiles")
    .select("guidance_completed")
    .eq("id", user.id)
    .single();

  if (fetchError) {
    return { error: fetchError.message };
  }

  const completed = profile?.guidance_completed ?? [];
  if (completed.includes(page)) {
    return { ok: true };
  }

  const { error: updateError } = await supabase
    .from("profiles")
    .update({
      guidance_completed: [...completed, page],
      updated_at: new Date().toISOString(),
    })
    .eq("id", user.id);

  if (updateError) {
    return { error: updateError.message };
  }

  revalidatePath("/", "layout");
  return { ok: true };
}
