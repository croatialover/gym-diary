export interface ActiveWorkoutSession {
  id: string;
  planDayId: string | null;
  planDayName: string;
  startedAt: string;
  restTimerEnabled: boolean;
  restSeconds: number;
  exercises: SessionExercise[];
}

import type { ExerciseType } from "@/lib/exercise-types";

export interface SessionExercise {
  exerciseId: string;
  name: string;
  category: string;
  exerciseType?: ExerciseType;
  notes?: string | null;
  completed: boolean;
  sets: SessionSet[];
}

export interface SessionSet {
  weight: number;
  reps: number;
  loggedAt: string;
}

export const SESSION_STORAGE_KEY = "gym-diary-active-session";
export const DEFAULT_REST_SECONDS = 90;

export function createSessionId(): string {
  return `session-${Date.now()}`;
}

export function loadSession(): ActiveWorkoutSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as ActiveWorkoutSession;
  } catch {
    return null;
  }
}

export function saveSession(session: ActiveWorkoutSession): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
}

export function clearSession(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(SESSION_STORAGE_KEY);
}
