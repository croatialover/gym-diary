"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays } from "lucide-react";
import { createTrainingPlan } from "@/app/actions/plan";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export function PlanWelcome() {
  const router = useRouter();
  const [open, setOpen] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleStart() {
    setLoading(true);
    setError(null);
    const result = await createTrainingPlan("My First Plan", {
      seedStarterExercises: true,
    });
    if (result?.error) {
      setError(result.error);
      setLoading(false);
      return;
    }
    router.refresh();
  }

  return (
    <>
      <Card className="mx-auto max-w-lg">
        <CardHeader className="text-center">
          <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
            <CalendarDays className="h-6 w-6 text-primary" />
          </div>
          <CardTitle>Training Plan</CardTitle>
          <CardDescription>
            Create your first plan with a Push / Pull / Legs split and starter
            exercises ready to go.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button
            className="h-12 w-full text-base"
            disabled={loading}
            onClick={() => setOpen(true)}
          >
            {loading ? "Creating…" : "Create my first plan"}
          </Button>
        </CardContent>
      </Card>

      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (!loading) setOpen(next);
        }}
      >
        <DialogContent className="sm:max-w-md" showCloseButton={!loading}>
          <DialogHeader>
            <DialogTitle>Welcome to plan creation</DialogTitle>
            <DialogDescription>
              We&apos;ll set up &quot;My First Plan&quot; with 3 days (Push, Pull, Legs)
              and add classic starter exercises — bench, squat, rows, pull-ups, and
              more. You can rename, remove, or swap anything after.
            </DialogDescription>
          </DialogHeader>
          <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
            <li>8 starter lifts across your stockpile and plan days</li>
            <li>Rename days and focus muscles however you like</li>
            <li>Create more plans later if you want to rotate programs</li>
          </ul>
          {error && (
            <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button
              className="h-11 w-full"
              disabled={loading}
              onClick={handleStart}
            >
              {loading ? "Creating…" : "Start"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
