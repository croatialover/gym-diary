import type { DashboardStats, WorkoutLogWithExercise } from "@/lib/types";
import { KG_TO_LB, type WeightUnit } from "@/lib/weight-units";

function startOfWeek(date: Date): string {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  d.setHours(0, 0, 0, 0);
  return d.toISOString().split("T")[0];
}

export function startOfWeekISO(date: Date): string {
  return startOfWeek(date);
}

export function buildDashboardStats(
  logs: WorkoutLogWithExercise[],
  exerciseCount: number
): DashboardStats {
  const weekStart = startOfWeek(new Date());
  const weekLogs = logs.filter((log) => log.date >= weekStart);
  const sessionDates = new Set(weekLogs.map((log) => log.date));

  const totalVolumeThisWeek = weekLogs.reduce((sum, log) => {
    const sets = log.sets ?? 1;
    return sum + log.weight * log.reps * sets;
  }, 0);

  return {
    exerciseCount,
    sessionsThisWeek: sessionDates.size,
    totalVolumeThisWeek: Math.round(totalVolumeThisWeek),
  };
}

export function formatVolume(kg: number, unit: WeightUnit = "kg"): string {
  if (unit === "lb") {
    const lbs = kg * KG_TO_LB;
    if (lbs >= 10000) return `${(lbs / 1000).toFixed(1)}k lb`;
    return `${Math.round(lbs).toLocaleString()} lb`;
  }
  if (kg >= 1000) {
    return `${(kg / 1000).toFixed(1)}t`;
  }
  return `${kg.toLocaleString()} kg`;
}
