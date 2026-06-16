"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface LazyScrollListProps<T> {
  items: T[];
  getKey: (item: T) => string;
  renderItem: (item: T, index: number) => React.ReactNode;
  initialCount?: number;
  step?: number;
  maxHeight?: string;
  /** When false, never traps scroll — only incrementally mounts items (good for full-page lists). */
  enableScrollContainer?: boolean;
  layout?: "list" | "grid";
  listClassName?: string;
  gridClassName?: string;
  itemClassName?: string;
  emptyState?: React.ReactNode;
  footer?: React.ReactNode;
}

function getMaxHeightPx(maxHeight: string): number {
  if (typeof document === "undefined") return 360;

  const probe = document.createElement("div");
  probe.style.cssText = `position:fixed;visibility:hidden;pointer-events:none;max-height:${maxHeight};height:10000px;width:1px;top:0;left:0;`;
  document.body.appendChild(probe);
  const px = probe.clientHeight;
  document.body.removeChild(probe);
  return px;
}

export function LazyScrollList<T>({
  items,
  getKey,
  renderItem,
  initialCount = 6,
  step = 6,
  maxHeight = "min(40vh,360px)",
  enableScrollContainer = true,
  layout = "list",
  listClassName,
  gridClassName,
  itemClassName,
  emptyState,
  footer,
}: LazyScrollListProps<T>) {
  const [visibleCount, setVisibleCount] = useState(initialCount);
  const scrollRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const [useScrollContainer, setUseScrollContainer] = useState(false);

  useEffect(() => {
    setVisibleCount(initialCount);
  }, [items, initialCount]);

  const visibleItems = items.slice(0, visibleCount);
  const hasMore = visibleCount < items.length;

  const measureOverflow = useCallback(() => {
    if (!enableScrollContainer) {
      setUseScrollContainer(false);
      return;
    }

    const content = contentRef.current;
    if (!content) return;

    const maxPx = getMaxHeightPx(maxHeight);
    setUseScrollContainer(content.scrollHeight > maxPx + 2);
  }, [enableScrollContainer, maxHeight]);

  useEffect(() => {
    measureOverflow();

    const content = contentRef.current;
    if (!content) return;

    const observer = new ResizeObserver(measureOverflow);
    observer.observe(content);
    window.addEventListener("resize", measureOverflow);

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measureOverflow);
    };
  }, [measureOverflow, visibleCount, items.length]);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || !hasMore) return;

    const root = useScrollContainer ? scrollRef.current : null;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisibleCount((count) => Math.min(count + step, items.length));
        }
      },
      { root, rootMargin: "80px" }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasMore, items.length, step, visibleCount, useScrollContainer]);

  if (items.length === 0) {
    return emptyState ? <>{emptyState}</> : null;
  }

  const itemsNode =
    layout === "grid" ? (
      <div className={cn("grid", gridClassName, listClassName)}>
        {visibleItems.map((item, index) => (
          <div key={getKey(item)}>{renderItem(item, index)}</div>
        ))}
      </div>
    ) : (
      <ul className={cn("space-y-2", listClassName)}>
        {visibleItems.map((item, index) => (
          <li key={getKey(item)} className={itemClassName}>
            {renderItem(item, index)}
          </li>
        ))}
      </ul>
    );

  return (
    <div
      ref={scrollRef}
      className={cn(useScrollContainer && "overflow-y-auto overscroll-contain")}
      style={useScrollContainer ? { maxHeight } : undefined}
    >
      <div ref={contentRef}>
        {itemsNode}

        {hasMore && (
          <>
            <div ref={sentinelRef} className="h-1" aria-hidden />
            <div
              className={cn(
                "pt-2 pb-1",
                useScrollContainer &&
                  "sticky bottom-0 border-t bg-card/90"
              )}
            >
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-9 w-full text-muted-foreground"
                onClick={() =>
                  setVisibleCount((count) => Math.min(count + step, items.length))
                }
              >
                Show more ({items.length - visibleCount} left)
              </Button>
            </div>
          </>
        )}

        {!hasMore && items.length > initialCount && (
          <p className="pt-2 text-center text-xs text-muted-foreground">
            All {items.length} shown
          </p>
        )}

        {footer}
      </div>
    </div>
  );
}
