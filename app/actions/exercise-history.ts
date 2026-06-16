"use server";

import type { ExerciseType } from "@/lib/exercise-types";
import { createClient } from "@/utils/supabase/server";

export interface ExerciseLogEntry {
  id: string;
  weight: number;
  reps: number;
  date: string;
  estimated_1rm: number;
  created_at: string;
  workout_session_id: string | null;
}

export interface ExerciseHistoryStats {
  totalSets: number;
  bestWeight: number;
  bestE1rm: number;
  firstLogDate: string | null;
  lastLogDate: string | null;
}

export interface ExerciseHistoryPage {
  logs: ExerciseLogEntry[];
  total: number;
  hasMore: boolean;
  exercise: { name: string; category: string; exercise_type: ExerciseType };
  stats: ExerciseHistoryStats;
}

const PAGE_SIZE = 40;

export async function getExerciseHistory(
  exerciseId: string,
  offset = 0,
  limit = PAGE_SIZE
): Promise<{ page?: ExerciseHistoryPage; error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const { data: exercise, error: exerciseError } = await supabase
    .from("exercises")
    .select("id, name, category, exercise_type")
    .eq("id", exerciseId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (exerciseError) return { error: exerciseError.message };
  if (!exercise) return { error: "Exercise not found" };

  const { count, error: countError } = await supabase
    .from("workout_logs")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id)
    .eq("exercise_id", exerciseId);

  if (countError) return { error: countError.message };

  const total = count ?? 0;

  const { data: logs, error: logsError } = await supabase
    .from("workout_logs")
    .select("id, weight, reps, date, estimated_1rm, created_at, workout_session_id")
    .eq("user_id", user.id)
    .eq("exercise_id", exerciseId)
    .order("date", { ascending: false })
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (logsError) return { error: logsError.message };

  let stats: ExerciseHistoryStats = {
    totalSets: total,
    bestWeight: 0,
    bestE1rm: 0,
    firstLogDate: null,
    lastLogDate: null,
  };

  if (offset === 0 && total > 0) {
    const { data: aggLogs } = await supabase
      .from("workout_logs")
      .select("weight, estimated_1rm, date")
      .eq("user_id", user.id)
      .eq("exercise_id", exerciseId)
      .order("date", { ascending: true })
      .limit(5000);

    if (aggLogs?.length) {
      const e1rms = aggLogs
        .map((l) => l.estimated_1rm)
        .filter((value) => value > 0);
      stats = {
        totalSets: total,
        bestWeight: Math.max(...aggLogs.map((l) => l.weight)),
        bestE1rm: e1rms.length > 0 ? Math.max(...e1rms) : 0,
        firstLogDate: aggLogs[0]?.date ?? null,
        lastLogDate: aggLogs[aggLogs.length - 1]?.date ?? null,
      };
    }
  }

  return {
    page: {
      logs: (logs ?? []) as ExerciseLogEntry[],
      total,
      hasMore: offset + limit < total,
      exercise: {
        name: exercise.name,
        category: exercise.category,
        exercise_type: exercise.exercise_type as ExerciseType,
      },
      stats,
    },
  };
}
