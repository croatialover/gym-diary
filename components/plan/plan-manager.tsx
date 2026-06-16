"use client";

import { useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import {
  createTrainingPlan,
  deleteTrainingPlan,
  setActivePlan,
  updatePlanName,
} from "@/app/actions/plan";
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
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { cn } from "@/lib/utils";

interface PlanSummary {
  id: string;
  name: string;
  is_active: boolean;
}

interface PlanManagerProps {
  plans: PlanSummary[];
  activePlanId: string;
  activePlanName: string;
}

export function PlanManager({
  plans: initial,
  activePlanId,
  activePlanName,
}: PlanManagerProps) {
  const [plans] = useState(initial);
  const [name, setName] = useState(activePlanName);
  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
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
    const form = e.currentTarget;
    const planName = (new FormData(form).get("name") as string).trim();
    const result = await createTrainingPlan(planName || "New Plan");
    setLoading(false);
    if (result?.error) return;
    window.location.reload();
  }

  async function handleRename(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const result = await updatePlanName(activePlanId, name);
    if (result?.error) {
      setLoading(false);
      return;
    }
    setEditOpen(false);
    setLoading(false);
    window.location.reload();
  }

  async function handleDelete() {
    setLoading(true);
    const result = await deleteTrainingPlan(activePlanId);
    setLoading(false);
    if (result?.error) return false;
    window.location.reload();
    return true;
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Your plans</CardTitle>
        <CardDescription>
          Switch programs, rename, or start fresh — no fixed weekly calendar.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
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
          <Dialog open={createOpen} onOpenChange={setCreateOpen}>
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
                <DialogDescription>
                  Starts with 3 empty days you can rename freely.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleCreate} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="new-plan-name">Plan name</Label>
                  <Input
                    id="new-plan-name"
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

        <div className="flex flex-wrap gap-2 border-t pt-4">
          <Dialog open={editOpen} onOpenChange={setEditOpen}>
            <DialogTrigger
              render={
                <Button variant="outline" size="sm" className="h-9">
                  <Pencil className="mr-1.5 h-3.5 w-3.5" />
                  Rename active plan
                </Button>
              }
            />
            <DialogContent className="sm:max-w-sm">
              <DialogHeader>
                <DialogTitle>Rename plan</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleRename} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="rename-plan">Plan name</Label>
                  <Input
                    id="rename-plan"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="h-11"
                    required
                  />
                </div>
                <Button type="submit" className="h-11 w-full" disabled={loading}>
                  Save name
                </Button>
              </form>
            </DialogContent>
          </Dialog>
          <Button
            variant="outline"
            size="sm"
            className={cn("h-9 text-destructive hover:text-destructive")}
            disabled={loading}
            onClick={() => setDeleteOpen(true)}
          >
            <Trash2 className="mr-1.5 h-3.5 w-3.5" />
            Delete active plan
          </Button>
        </div>
      </CardContent>

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete training plan?"
        description={`"${activePlanName}" and all its days and exercise assignments will be permanently removed.`}
        confirmLabel="Delete plan"
        loading={loading}
        onConfirm={handleDelete}
      />
    </Card>
  );
}
