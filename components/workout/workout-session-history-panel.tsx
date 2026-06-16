"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ChevronRight, Clock, Search } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select";
import { LazyScrollList } from "@/components/dashboard/lazy-scroll-list";
import { WorkoutSessionSummaryDialog } from "@/components/workout/workout-session-summary-dialog";
import { buttonVariants } from "@/components/ui/button";
import { useWeightUnit } from "@/components/providers/weight-unit-provider";
import { formatVolume } from "@/lib/dashboard-stats";
import { formatWorkoutElapsed } from "@/lib/workout-timer";
import type { WorkoutSessionHistoryItem } from "@/lib/workout-session-db";
import { cn } from "@/lib/utils";

type DateFilter = "all" | "7d" | "30d";

interface WorkoutSessionHistoryPanelProps {
  sessions: WorkoutSessionHistoryItem[];
  title?: string;
  description?: string;
  listMaxHeight?: string;
  showViewAllLink?: boolean;
}

export function WorkoutSessionHistoryPanel({
  sessions,
  title = "Previous workouts",
  description,
  listMaxHeight = "min(50vh,420px)",
  showViewAllLink = false,
}: WorkoutSessionHistoryPanelProps) {
  const { unit } = useWeightUnit();
  const [search, setSearch] = useState("");
  const [dateFilter, setDateFilter] = useState<DateFilter>("all");
  const [dayFilter, setDayFilter] = useState<string>("all");
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  const planDayOptions = useMemo(() => {
    const names = new Set(sessions.map((s) => s.planDayName));
    return Array.from(names).sort((a, b) => a.localeCompare(b));
  }, [sessions]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const now = Date.now();
    const cutoff =
      dateFilter === "7d"
        ? now - 7 * 86400000
        : dateFilter === "30d"
          ? now - 30 * 86400000
          : 0;

    return sessions.filter((session) => {
      if (dateFilter !== "all" && new Date(session.finishedAt).getTime() < cutoff) {
        return false;
      }
      if (dayFilter !== "all" && session.planDayName !== dayFilter) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        session.planDayName,
        session.workoutDate,
        ...session.exerciseNames,
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [sessions, search, dateFilter, dayFilter]);

  const defaultDescription =
    sessions.length === 0
      ? "Completed sessions will show up here with duration and volume."
      : `${filtered.length} of ${sessions.length} shown · tap a session for the full log`;

  function openSession(sessionId: string) {
    setSelectedSessionId(sessionId);
    setDialogOpen(true);
  }

  return (
    <>
      <Card className="w-full">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">{title}</CardTitle>
          <CardDescription>{description ?? defaultDescription}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {sessions.length > 0 && (
            <div className="space-y-2">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search day or exercise…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="h-10 pl-9"
                  aria-label="Search workouts"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Select
                  value={dateFilter}
                  onValueChange={(v) => v && setDateFilter(v as DateFilter)}
                >
                  <SelectTrigger className="h-10 w-full">
                    <span>
                      {dateFilter === "all"
                        ? "All time"
                        : dateFilter === "7d"
                          ? "Last 7 days"
                          : "Last 30 days"}
                    </span>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All time</SelectItem>
                    <SelectItem value="7d">Last 7 days</SelectItem>
                    <SelectItem value="30d">Last 30 days</SelectItem>
                  </SelectContent>
                </Select>
                <Select
                  value={dayFilter}
                  onValueChange={(v) => v && setDayFilter(v)}
                >
                  <SelectTrigger className="h-10 w-full">
                    <span>{dayFilter === "all" ? "All plan days" : dayFilter}</span>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All plan days</SelectItem>
                    {planDayOptions.map((name) => (
                      <SelectItem key={name} value={name}>
                        {name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}

          {filtered.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              {sessions.length === 0
                ? "No completed workouts yet."
                : "No matches for your filters."}
            </p>
          ) : (
            <LazyScrollList
              items={filtered}
              getKey={(session) => session.id}
              maxHeight={listMaxHeight}
              initialCount={8}
              step={8}
              renderItem={(session) => (
                <button
                  type="button"
                  onClick={() => openSession(session.id)}
                  className="w-full cursor-pointer rounded-lg border bg-muted/20 px-3 py-3 text-left transition-colors hover:bg-muted/40 active:bg-muted/50"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{session.planDayName}</p>
                      <p className="text-xs text-muted-foreground">
                        {session.workoutDate}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1 text-muted-foreground">
                      <div className="text-right text-xs">
                        <p className="inline-flex items-center justify-end gap-1 font-semibold tabular-nums text-foreground">
                          <Clock className="h-3.5 w-3.5" />
                          {formatWorkoutElapsed(session.durationSeconds * 1000)}
                        </p>
                        <p>
                          {session.totalSets} sets ·{" "}
                          {formatVolume(Math.round(session.totalVolumeKg), unit)}
                        </p>
                      </div>
                      <ChevronRight className="h-4 w-4" />
                    </div>
                  </div>
                  {session.exerciseNames.length > 0 && (
                    <p className={cn("mt-1.5 line-clamp-2 text-xs text-muted-foreground")}>
                      {session.exerciseNames.join(" · ")}
                    </p>
                  )}
                </button>
              )}
            />
          )}
        </CardContent>
        {showViewAllLink && sessions.length > 0 && (
          <CardFooter className="border-t pt-4">
            <Link
              href="/workout"
              className={cn(buttonVariants({ variant: "outline" }), "h-10 w-full")}
            >
              View all on Workout page
            </Link>
          </CardFooter>
        )}
      </Card>

      <WorkoutSessionSummaryDialog
        sessionId={selectedSessionId}
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onSessionDeleted={() => setSelectedSessionId(null)}
      />
    </>
  );
}
