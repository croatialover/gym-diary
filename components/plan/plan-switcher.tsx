"use client";

import { useState } from "react";
import { createTrainingPlan, setActivePlan } from "@/app/actions/plan";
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
import { cn } from "@/lib/utils";

interface PlanSummary {
  id: string;
  name: string;
  is_active: boolean;
}

interface PlanSwitcherProps {
  plans: PlanSummary[];
  activePlanId: string;
}

export function PlanSwitcher({ plans: initial, activePlanId }: PlanSwitcherProps) {
  const [plans] = useState(initial);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSwitch(planId: string) {
    if (planId === activePlanId) return;
    setLoading(true);
    const result = await setActivePlan(planId);
    setLoading(false);
    if (result?.error) return;
    window.location.reload();
  }

  async function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const name = (new FormData(e.currentTarget).get("name") as string).trim();
    const result = await createTrainingPlan(name || "New Program");
    setLoading(false);
    if (result?.error) return;
    window.location.reload();
  }

  return (
    <div className="flex flex-wrap gap-2">
      {plans.map((p) => (
        <Button
          key={p.id}
          variant={p.id === activePlanId ? "default" : "outline"}
          size="sm"
          className="h-9"
          disabled={loading}
          onClick={() => handleSwitch(p.id)}
        >
          {p.name}
        </Button>
      ))}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger
          render={
            <Button variant="outline" size="sm" className="h-9">
              + New plan
            </Button>
          }
        />
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>New training plan</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="plan-name">Plan name</Label>
              <Input
                id="plan-name"
                name="name"
                placeholder="e.g. Summer Cut"
                className="h-11"
                required
              />
            </div>
            <Button type="submit" className="h-11 w-full" disabled={loading}>
              Create plan
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
