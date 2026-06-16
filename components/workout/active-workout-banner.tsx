"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Play } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function ActiveWorkoutBanner() {
  const pathname = usePathname();

  if (pathname.startsWith("/workout")) {
    return null;
  }

  return (
    <div className="border-b border-primary/20 bg-primary/10 px-4 py-2">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
        <p className="text-sm font-medium text-primary">Workout in progress</p>
        <Link
          href="/workout"
          className={cn(buttonVariants({ size: "sm", variant: "default" }), "h-8 shrink-0")}
        >
          <Play className="mr-1.5 h-3.5 w-3.5" />
          Resume
        </Link>
      </div>
    </div>
  );
}
