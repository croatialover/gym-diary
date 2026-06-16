"use client";

import { Dumbbell, LogOut } from "lucide-react";
import { signOut } from "@/app/actions/auth";
import { WeightUnitToggle } from "@/components/workout/weight-unit-toggle";
import { useWeightUnit } from "@/components/providers/weight-unit-provider";
import { Button } from "@/components/ui/button";

interface AppHeaderProps {
  displayName?: string | null;
  email?: string | null;
}

export function AppHeader({ displayName, email }: AppHeaderProps) {
  const { unit, setUnit } = useWeightUnit();
  const label = displayName?.trim() || email || "";

  return (
    <header className="sticky top-0 z-10 border-b bg-background/80 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3">
        <div className="flex min-w-0 items-center gap-2">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Dumbbell className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-base font-semibold leading-none">Gym Diary</h1>
            {label && (
              <p className="max-w-[120px] truncate text-xs text-muted-foreground sm:max-w-none">
                {label}
              </p>
            )}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <WeightUnitToggle unit={unit} onChange={setUnit} />
          <form action={signOut}>
            <Button variant="ghost" size="icon" type="submit" className="h-9 w-9">
              <LogOut className="h-4 w-4" />
              <span className="sr-only">Sign out</span>
            </Button>
          </form>
        </div>
      </div>
    </header>
  );
}
