"use client";

import { CalendarDays, Dumbbell, Weight } from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useWeightUnit } from "@/components/providers/weight-unit-provider";
import { formatVolume } from "@/lib/dashboard-stats";
import type { DashboardStats } from "@/lib/types";

interface StatsRowProps {
  stats: DashboardStats;
}

export function StatsRow({ stats }: StatsRowProps) {
  const { unit } = useWeightUnit();
  const items = [
    {
      label: "Exercises",
      value: stats.exerciseCount.toString(),
      icon: Dumbbell,
    },
    {
      label: "Workouts this week",
      value: stats.sessionsThisWeek.toString(),
      icon: CalendarDays,
    },
    {
      label: "Volume this week",
      value: formatVolume(stats.totalVolumeThisWeek, unit),
      icon: Weight,
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-3">
      {items.map((item) => (
        <Card key={item.label}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {item.label}
            </CardTitle>
            <item.icon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold tabular-nums">{item.value}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
