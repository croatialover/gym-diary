import { Minus, TrendingDown, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";

type DeltaTone = "positive" | "negative" | "neutral" | "new";

interface DeltaLabelProps {
  value: number | null;
  label?: string;
  unit?: string;
  className?: string;
  /** When true, positive numbers are good (green). When false, inverted. */
  positiveIsGood?: boolean;
  variant?: "badge" | "inline";
}

function resolveTone(
  value: number | null,
  positiveIsGood: boolean
): DeltaTone {
  if (value == null) return "new";
  if (Math.abs(value) < 0.05) return "neutral";
  if (value > 0) return positiveIsGood ? "positive" : "negative";
  return positiveIsGood ? "negative" : "positive";
}

const toneStyles: Record<DeltaTone, string> = {
  positive: "text-emerald-700 dark:text-emerald-400",
  negative: "text-rose-700 dark:text-rose-400",
  neutral: "text-muted-foreground",
  new: "text-sky-700 dark:text-sky-400",
};

const badgeStyles: Record<DeltaTone, string> = {
  positive: "border-emerald-500/25 bg-emerald-500/10",
  negative: "border-rose-500/25 bg-rose-500/10",
  neutral: "border-border bg-muted/40",
  new: "border-sky-500/25 bg-sky-500/10",
};

function formatValue(value: number, unit?: string) {
  const rounded = Number.isInteger(value) ? value.toString() : value.toFixed(1);
  const sign = value > 0 ? "+" : "";
  return `${sign}${rounded}${unit ? ` ${unit}` : ""}`;
}

export function DeltaLabel({
  value,
  label,
  unit,
  className,
  positiveIsGood = true,
  variant = "badge",
}: DeltaLabelProps) {
  const tone = resolveTone(value, positiveIsGood);
  const text = label ?? (value == null ? "First time" : formatValue(value, unit));

  const Icon =
    tone === "positive"
      ? TrendingUp
      : tone === "negative"
        ? TrendingDown
        : tone === "neutral"
          ? Minus
          : null;

  if (variant === "inline") {
    return (
      <span className={cn("inline-flex items-center gap-1 text-xs font-medium tabular-nums", toneStyles[tone], className)}>
        {Icon && <Icon className="h-3 w-3 shrink-0" />}
        {text}
      </span>
    );
  }

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium tabular-nums",
        badgeStyles[tone],
        toneStyles[tone],
        className
      )}
    >
      {Icon && <Icon className="h-3 w-3 shrink-0" />}
      {text}
    </span>
  );
}

export function StaticDeltaLabel({
  text,
  tone = "neutral",
  className,
}: {
  text: string;
  tone?: DeltaTone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium",
        badgeStyles[tone],
        toneStyles[tone],
        className
      )}
    >
      {text}
    </span>
  );
}
