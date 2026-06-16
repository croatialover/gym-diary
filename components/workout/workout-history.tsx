"use client";

import { WorkoutSessionHistoryPanel } from "@/components/workout/workout-session-history-panel";
import type { WorkoutSessionHistoryItem } from "@/lib/workout-session-db";

interface WorkoutHistoryProps {
  sessions: WorkoutSessionHistoryItem[];
}

export function WorkoutHistory({ sessions }: WorkoutHistoryProps) {
  return <WorkoutSessionHistoryPanel sessions={sessions} />;
}
