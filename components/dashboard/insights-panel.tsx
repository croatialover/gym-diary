"use client";

import { useMemo } from "react";
import { Flame, Lightbulb } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { LazyScrollList } from "@/components/dashboard/lazy-scroll-list";
import { useWeightUnit } from "@/components/providers/weight-unit-provider";
import { generateInsights, type GenerateInsightsInput } from "@/lib/insights";

type InsightsPanelProps = Omit<GenerateInsightsInput, "unit">;

const iconMap = {
  overload: Flame,
  info: Lightbulb,
};

const styleMap = {
  overload: "border-emerald-500/20 bg-emerald-500/5",
  info: "border-blue-500/20 bg-blue-500/5",
};

export function InsightsPanel({
  targets,
  stats,
  suggestedDay,
  logs,
  hasPlan,
}: InsightsPanelProps) {
  const { unit } = useWeightUnit();
  const insights = useMemo(
    () => generateInsights({ targets, stats, suggestedDay, logs, hasPlan, unit }),
    [targets, stats, suggestedDay, logs, hasPlan, unit]
  );

  if (insights.length === 0) return null;

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle>Performance Insights</CardTitle>
        <CardDescription>
          Tips based on your recent training
          {insights.length > 3 && (
            <span className="text-muted-foreground"> · {insights.length} insights</span>
          )}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <LazyScrollList
          items={insights}
          getKey={(item) => item.id}
          maxHeight="min(32vh,320px)"
          initialCount={4}
          step={4}
          listClassName="space-y-3"
          renderItem={(insight) => {
            const Icon = iconMap[insight.type];
            return (
              <div
                className={`flex items-start gap-3 rounded-lg border p-3 ${styleMap[insight.type]}`}
              >
                <Icon className="mt-0.5 h-4 w-4 shrink-0" />
                <p className="text-sm leading-relaxed">{insight.message}</p>
              </div>
            );
          }}
        />
      </CardContent>
    </Card>
  );
}
