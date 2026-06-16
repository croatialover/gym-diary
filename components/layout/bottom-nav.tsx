"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, Dumbbell, Home, Play } from "lucide-react";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Home", icon: Home },
  { href: "/exercises", label: "Stockpile", icon: Dumbbell },
  { href: "/plan", label: "Plan", icon: CalendarDays },
  { href: "/workout", label: "Workout", icon: Play },
];

interface BottomNavProps {
  hasActiveWorkout?: boolean;
}

export function BottomNav({ hasActiveWorkout = false }: BottomNavProps) {
  const pathname = usePathname();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 border-t bg-background/95 backdrop-blur-sm pb-[env(safe-area-inset-bottom)]">
      <div className="mx-auto flex max-w-lg items-stretch justify-around">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = pathname.startsWith(href);
          const isWorkout = href === "/workout";
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "relative flex min-h-[56px] min-w-[64px] flex-1 flex-col items-center justify-center gap-0.5 text-xs transition-colors",
                active
                  ? "font-medium text-primary"
                  : "text-muted-foreground",
                hasActiveWorkout && isWorkout && !active && "text-primary/80"
              )}
            >
              <span className="relative">
                <Icon className="h-5 w-5" />
                {hasActiveWorkout && isWorkout && (
                  <span className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-primary ring-2 ring-background" />
                )}
              </span>
              {label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
