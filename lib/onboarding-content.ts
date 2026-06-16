import type { OnboardingPage } from "@/lib/onboarding";

export interface PageGuidanceContent {
  title: string;
  description: string;
  steps: string[];
}

export const PAGE_GUIDANCE: Record<OnboardingPage, PageGuidanceContent> = {
  dashboard: {
    title: "Welcome to Gym Diary",
    description: "Your home base for training progress and session history.",
    steps: [
      "Check suggested day targets and performance insights after you log workouts.",
      "Current maximums rank your top lifts by estimated 1RM.",
      "Use quick actions to jump to your plan, stockpile, or start a session.",
    ],
  },
  exercises: {
    title: "Exercise Stockpile",
    description: "Build your personal exercise library here.",
    steps: [
      "Add exercises with optional categories — type whatever fits you.",
      "Filter by category chips once you have a few tagged.",
      "Exercises you add here can be assigned to training plan days.",
    ],
  },
  plan: {
    title: "Training Plan",
    description: "Flexible split days — no locked weekly calendar.",
    steps: [
      "Rename days and add exercises from your stockpile.",
      "On desktop, drag the handle to reorder exercises within a day.",
      "Create multiple plans and switch between them anytime.",
    ],
  },
  workout: {
    title: "Workout Session",
    description: "Fast logging when you're at the gym.",
    steps: [
      "Choose your training plan and today's day in pre-flight.",
      "Tweak the exercise list or add sudden-death extras before you start.",
      "Log sets in any order — finish to save to your history.",
    ],
  },
};
