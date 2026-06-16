"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { listUserExercises } from "@/app/actions/exercises";
import {
  deleteCompletedWorkoutSession,
  getWorkoutSessionDetail,
} from "@/app/actions/workout-session";
import { WorkoutSessionSummaryContent } from "@/components/workout/workout-session-summary-content";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Exercise } from "@/lib/types";
import type { WorkoutSessionDetail } from "@/lib/workout-session-db";

interface WorkoutSessionSummaryDialogProps {
  sessionId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSessionDeleted?: () => void;
}

export function WorkoutSessionSummaryDialog({
  sessionId,
  open,
  onOpenChange,
  onSessionDeleted,
}: WorkoutSessionSummaryDialogProps) {
  const router = useRouter();
  const [detail, setDetail] = useState<WorkoutSessionDetail | null>(null);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadDetail = useCallback(async () => {
    if (!sessionId) return;

    setLoading(true);
    setError(null);

    const result = await getWorkoutSessionDetail(sessionId);
    setLoading(false);

    if (result.error) {
      setError(result.error);
      setDetail(null);
      return;
    }

    setDetail(result.detail ?? null);
  }, [sessionId]);

  const loadExercises = useCallback(async () => {
    const result = await listUserExercises();
    if (result.exercises) {
      setExercises(result.exercises as Exercise[]);
    }
  }, []);

  useEffect(() => {
    if (!open || !sessionId) {
      setDetail(null);
      setExercises([]);
      setError(null);
      return;
    }

    void loadDetail();
    void loadExercises();
  }, [open, sessionId, loadDetail, loadExercises]);

  async function handleLogChanged() {
    if (!sessionId) return;
    const result = await getWorkoutSessionDetail(sessionId);
    if (result.error) {
      setError(result.error);
      return;
    }
    if (!result.detail) {
      onOpenChange(false);
      onSessionDeleted?.();
      router.refresh();
      return;
    }
    setDetail(result.detail);
    router.refresh();
  }

  async function confirmDeleteSession() {
    if (!sessionId) return false;
    setDeleting(true);
    const result = await deleteCompletedWorkoutSession(sessionId);
    setDeleting(false);

    if (result.error) {
      setError(result.error);
      return false;
    }

    onOpenChange(false);
    onSessionDeleted?.();
    router.refresh();
    return true;
  }

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="flex max-h-[85vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-md">
          <div className="space-y-1 border-b p-4">
            <DialogHeader>
              <DialogTitle>{detail?.planDayName ?? "Workout summary"}</DialogTitle>
              <DialogDescription>
                {loading
                  ? "Loading session…"
                  : error
                    ? error
                    : "Edit sets, add forgotten exercises, or delete the workout below"}
              </DialogDescription>
            </DialogHeader>
          </div>
          <div className="flex-1 overflow-y-auto p-4">
            {loading && (
              <p className="py-8 text-center text-sm text-muted-foreground">Loading…</p>
            )}
            {!loading && error && (
              <p className="py-8 text-center text-sm text-destructive">{error}</p>
            )}
            {!loading && detail && (
              <WorkoutSessionSummaryContent
                summary={detail}
                editable
                sessionId={sessionId ?? undefined}
                exercises={exercises}
                onLogChanged={() => void handleLogChanged()}
              />
            )}
          </div>
          {!loading && detail && (
            <div className="border-t p-4">
              <Button
                variant="outline"
                className="h-11 w-full text-destructive hover:bg-destructive/5 hover:text-destructive"
                onClick={() => setDeleteOpen(true)}
              >
                Delete entire workout
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete this workout?"
        description="All sets from this session will be removed from your history. This cannot be undone."
        confirmLabel="Delete workout"
        loading={deleting}
        onConfirm={confirmDeleteSession}
      />
    </>
  );
}
