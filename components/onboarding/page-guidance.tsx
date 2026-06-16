"use client";

import { useEffect, useState, useTransition } from "react";
import { usePathname } from "next/navigation";
import { markPageGuidanceSeen as markPageGuidanceSeenAction } from "@/app/actions/onboarding";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { PAGE_GUIDANCE } from "@/lib/onboarding-content";
import { isPageGuidanceSeen, type OnboardingPage } from "@/lib/onboarding";

interface PageGuidanceProps {
  page: OnboardingPage;
  completedPages: readonly string[];
}

export function PageGuidance({ page, completedPages }: PageGuidanceProps) {
  const content = PAGE_GUIDANCE[page];
  const [seen, setSeen] = useState(() => isPageGuidanceSeen(page, completedPages));
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    const alreadySeen = isPageGuidanceSeen(page, completedPages);
    setSeen(alreadySeen);
    if (!alreadySeen) {
      const timer = window.setTimeout(() => setOpen(true), 150);
      return () => window.clearTimeout(timer);
    }
    setOpen(false);
  }, [page, completedPages]);

  function dismiss() {
    setSeen(true);
    setOpen(false);
    startTransition(async () => {
      await markPageGuidanceSeenAction(page);
    });
  }

  if (seen) return null;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-md">
        <div className="space-y-4 p-4">
          <DialogHeader>
            <DialogTitle>{content.title}</DialogTitle>
            <DialogDescription>{content.description}</DialogDescription>
          </DialogHeader>
          <ol className="list-decimal space-y-2 pl-5 text-sm text-muted-foreground">
            {content.steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </div>
        <DialogFooter>
          <Button
            className="h-14 w-full text-base sm:h-11 sm:w-auto"
            onClick={dismiss}
            disabled={pending}
          >
            Got it
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

const PATH_TO_PAGE: Record<string, OnboardingPage> = {
  "/dashboard": "dashboard",
  "/exercises": "exercises",
  "/workout": "workout",
};

/** Layout-level guidance for main nav pages (plan handled on plan page). */
export function AppPageGuidance({
  completedPages,
}: {
  completedPages: readonly string[];
}) {
  const pathname = usePathname();
  const page = PATH_TO_PAGE[pathname];

  if (!page) return null;

  return <PageGuidance key={page} page={page} completedPages={completedPages} />;
}
