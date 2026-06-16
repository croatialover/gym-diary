"use client";

import { useState, type FormEvent } from "react";
import { Plus } from "lucide-react";
import { createPlanDay } from "@/app/actions/plan";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface AddDayDialogProps {
  planId: string;
}

export function AddDayDialog({ planId }: AddDayDialogProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const fd = new FormData(e.currentTarget);
    fd.set("plan_id", planId);
    const result = await createPlanDay(fd);
    setLoading(false);
    if (result?.error) {
      setError(result.error);
      return;
    }
    setOpen(false);
    window.location.reload();
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button variant="outline" size="sm" className="h-10">
            <Plus className="mr-1 h-4 w-4" />
            Add Day
          </Button>
        }
      />
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Add Training Day</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="day-name">Day name</Label>
            <Input
              id="day-name"
              name="name"
              placeholder="e.g. Day 4 — Chest & Legs"
              required
              className="h-11"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="day-focus">Focus muscles</Label>
            <Input
              id="day-focus"
              name="focus_muscles"
              placeholder="e.g. Chest, Quads, Calves"
              className="h-11"
            />
          </div>
          <Button type="submit" className="h-11 w-full" disabled={loading}>
            {loading ? "Adding..." : "Add Day"}
          </Button>
          {error && (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          )}
        </form>
      </DialogContent>
    </Dialog>
  );
}
