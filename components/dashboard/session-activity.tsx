"use client";

import { WorkoutSessionHistoryPanel } from "@/components/workout/workout-session-history-panel";
import type { WorkoutSessionHistoryItem } from "@/lib/workout-session-db";

interface SessionActivityProps {
  sessions: WorkoutSessionHistoryItem[];
}

export function SessionActivity({ sessions }: SessionActivityProps) {
  return (
    <WorkoutSessionHistoryPanel
      sessions={sessions}
      title="Recent workout activity"
      description="Completed workouts — search and tap any session for sets, reps, and weight."
      listMaxHeight="min(40vh,360px)"
      showViewAllLink
    />
  );
}
