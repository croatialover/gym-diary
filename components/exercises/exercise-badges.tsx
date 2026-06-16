import { categoryBadgeClass } from "@/lib/exercise-categories";
import {
  EXERCISE_TYPE_LABELS,
  EXERCISE_TYPE_SHORT_LABELS,
  exerciseTypeBadgeClass,
  parseExerciseType,
  type ExerciseType,
} from "@/lib/exercise-types";
import { cn } from "@/lib/utils";

function resolveType(value: unknown): ExerciseType {
  return parseExerciseType(value) ?? "compound";
}

interface ExerciseTypeBadgeProps {
  exerciseType: ExerciseType | unknown;
  className?: string;
}

/** Compact type pill — abbreviated on mobile, full label from sm up. */
export function ExerciseTypeBadge({ exerciseType, className }: ExerciseTypeBadgeProps) {
  const type = resolveType(exerciseType);

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[11px] font-medium leading-none sm:text-xs",
        exerciseTypeBadgeClass(type),
        className
      )}
      title={EXERCISE_TYPE_LABELS[type]}
    >
      <span className="sm:hidden">{EXERCISE_TYPE_SHORT_LABELS[type]}</span>
      <span className="hidden sm:inline">{EXERCISE_TYPE_LABELS[type]}</span>
    </span>
  );
}

interface ExerciseMetaBadgesProps {
  exerciseType: ExerciseType | unknown;
  category?: string | null;
  className?: string;
  showCategory?: boolean;
}

/** Category + exercise type badges that wrap cleanly on small screens. */
export function ExerciseMetaBadges({
  exerciseType,
  category,
  className,
  showCategory = true,
}: ExerciseMetaBadgesProps) {
  const trimmedCategory = category?.trim();

  return (
    <div className={cn("flex flex-wrap items-center gap-1.5", className)}>
      <ExerciseTypeBadge exerciseType={exerciseType} />
      {showCategory && trimmedCategory && (
        <span
          className={cn(
            "inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[11px] font-medium leading-none sm:text-xs",
            categoryBadgeClass(trimmedCategory)
          )}
        >
          {trimmedCategory}
        </span>
      )}
    </div>
  );
}
