import { cn } from "@/lib/utils";

interface ExerciseNotesProps {
  notes?: string | null;
  className?: string;
  /** compact: up to 2 lines in lists; full: full text on the active exercise card */
  variant?: "compact" | "full";
}

export function ExerciseNotes({
  notes,
  className,
  variant = "compact",
}: ExerciseNotesProps) {
  const text = notes?.trim();
  if (!text) return null;

  return (
    <p
      className={cn(
        "text-sm text-muted-foreground",
        variant === "compact" && "line-clamp-2",
        variant === "full" && "whitespace-pre-wrap leading-relaxed",
        className
      )}
    >
      <span className="font-medium text-foreground/80">Note:</span> {text}
    </p>
  );
}
