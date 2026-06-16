"use client";

import type { WeightUnit } from "@/lib/weight-units";
import { cn } from "@/lib/utils";

interface WeightUnitToggleProps {
  unit: WeightUnit;
  onChange: (unit: WeightUnit) => void;
  className?: string;
}

export function WeightUnitToggle({ unit, onChange, className }: WeightUnitToggleProps) {
  return (
    <div
      className={cn(
        "inline-flex shrink-0 rounded-lg border bg-muted/40 p-0.5",
        className
      )}
      role="group"
      aria-label="Weight unit"
    >
      {(["kg", "lb"] as const).map((option) => (
        <button
          key={option}
          type="button"
          onClick={() => onChange(option)}
          className={cn(
            "min-w-[2.25rem] rounded-md px-2 py-1 text-xs font-semibold uppercase tracking-wide transition-colors",
            unit === option
              ? "bg-background text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          {option}
        </button>
      ))}
    </div>
  );
}
