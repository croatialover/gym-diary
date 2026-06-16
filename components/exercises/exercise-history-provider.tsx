"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { ExerciseType } from "@/lib/exercise-types";
import {
  getExerciseHistory,
  type ExerciseHistoryStats,
  type ExerciseLogEntry,
} from "@/app/actions/exercise-history";
import { ExerciseHistoryDialog } from "@/components/exercises/exercise-history-dialog";

export interface ExerciseHistoryTarget {
  exerciseId: string;
  name: string;
  category?: string;
}

interface ExerciseHistoryContextValue {
  openExercise: (target: ExerciseHistoryTarget) => void;
}

const ExerciseHistoryContext = createContext<ExerciseHistoryContextValue | null>(
  null
);

export function ExerciseHistoryProvider({ children }: { children: ReactNode }) {
  const [target, setTarget] = useState<ExerciseHistoryTarget | null>(null);
  const [open, setOpen] = useState(false);

  const openExercise = useCallback((next: ExerciseHistoryTarget) => {
    setTarget(next);
    setOpen(true);
  }, []);

  return (
    <ExerciseHistoryContext.Provider value={{ openExercise }}>
      {children}
      <ExerciseHistoryDialog
        target={target}
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) setTarget(null);
        }}
      />
    </ExerciseHistoryContext.Provider>
  );
}

export function useExerciseHistory() {
  const ctx = useContext(ExerciseHistoryContext);
  if (!ctx) {
    throw new Error("useExerciseHistory must be used within ExerciseHistoryProvider");
  }
  return ctx;
}

/** Safe hook for components that may render outside provider (returns no-op). */
export function useExerciseHistoryOptional() {
  return useContext(ExerciseHistoryContext);
}

export function useExerciseHistoryLoader(
  exerciseId: string | null | undefined,
  open: boolean
) {
  const [logs, setLogs] = useState<ExerciseLogEntry[]>([]);
  const [stats, setStats] = useState<ExerciseHistoryStats | null>(null);
  const [exerciseMeta, setExerciseMeta] = useState<{
    name: string;
    category: string;
    exercise_type: ExerciseType;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const offsetRef = useRef(0);

  useEffect(() => {
    if (!open || !exerciseId) {
      setLogs([]);
      setStats(null);
      setExerciseMeta(null);
      setError(null);
      setHasMore(false);
      offsetRef.current = 0;
      return;
    }

    let cancelled = false;
    offsetRef.current = 0;
    setLoading(true);
    setError(null);
    setLogs([]);

    void getExerciseHistory(exerciseId, 0).then((result) => {
      if (cancelled) return;
      setLoading(false);
      if (result.error) {
        setError(result.error);
        return;
      }
      const page = result.page!;
      setLogs(page.logs);
      setStats(page.stats);
      setExerciseMeta(page.exercise);
      setHasMore(page.hasMore);
      offsetRef.current = page.logs.length;
    });

    return () => {
      cancelled = true;
    };
  }, [open, exerciseId]);

  const loadMore = useCallback(async () => {
    if (!exerciseId || loadingMore || !hasMore) return;

    setLoadingMore(true);
    const result = await getExerciseHistory(exerciseId, offsetRef.current);
    setLoadingMore(false);

    if (result.error) {
      setError(result.error);
      return;
    }

    const page = result.page!;
    setLogs((prev) => [...prev, ...page.logs]);
    setHasMore(page.hasMore);
    offsetRef.current += page.logs.length;
  }, [exerciseId, hasMore, loadingMore]);

  const reload = useCallback(async () => {
    if (!exerciseId) return;

    offsetRef.current = 0;
    setLoading(true);
    setError(null);

    const result = await getExerciseHistory(exerciseId, 0);
    setLoading(false);

    if (result.error) {
      setError(result.error);
      return;
    }

    const page = result.page!;
    setLogs(page.logs);
    setStats(page.stats);
    setExerciseMeta(page.exercise);
    setHasMore(page.hasMore);
    offsetRef.current = page.logs.length;
  }, [exerciseId]);

  return useMemo(
    () => ({
      logs,
      stats,
      exerciseMeta,
      loading,
      loadingMore,
      error,
      hasMore,
      loadMore,
      reload,
    }),
    [logs, stats, exerciseMeta, loading, loadingMore, error, hasMore, loadMore, reload]
  );
}
