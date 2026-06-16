export type OnboardingPage = "dashboard" | "exercises" | "plan" | "workout";

export const ALL_ONBOARDING_PAGES: OnboardingPage[] = [
  "dashboard",
  "exercises",
  "plan",
  "workout",
];

export function isPageGuidanceSeen(
  page: OnboardingPage,
  completedPages: readonly string[] | null | undefined
): boolean {
  return (completedPages ?? []).includes(page);
}
