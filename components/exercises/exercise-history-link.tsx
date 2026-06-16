"use client";

import { History } from "lucide-react";
import { useExerciseHistoryOptional } from "@/components/exercises/exercise-history-provider";
import { cn } from "@/lib/utils";

interface ExerciseHistoryLinkProps {
  exerciseId: string;
  name: string;
  category?: string;
  className?: string;
  stopPropagation?: boolean;
}

export function ExerciseHistoryLink({
  exerciseId,
  name,
  category,
  className,
  stopPropagation = true,
}: ExerciseHistoryLinkProps) {
  const ctx = useExerciseHistoryOptional();
  if (!ctx) return null;

  const { openExercise } = ctx;

  function handleClick(e: React.MouseEvent) {
    if (stopPropagation) e.stopPropagation();
    openExercise({ exerciseId, name, category });
  }

  return (
    <button
      type="button"
      aria-label={`View history for ${name}`}
      title="Set history"
      onClick={handleClick}
      className={cn(
        "inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
        className
      )}
    >
      <History className="h-4 w-4" />
    </button>
  );
}
