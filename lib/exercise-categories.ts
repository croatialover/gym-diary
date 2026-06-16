/** Fallback badge when category is empty or unknown */
export const UNCategorized_LABEL = "Uncategorized";

export function categoryBadgeClass(category: string | null | undefined): string {
  if (!category?.trim()) {
    return "bg-muted text-muted-foreground";
  }
  const hash = category.split("").reduce((a, c) => a + c.charCodeAt(0), 0);
  const palettes = [
    "bg-orange-500/10 text-orange-700 dark:text-orange-400",
    "bg-blue-500/10 text-blue-700 dark:text-blue-400",
    "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
    "bg-purple-500/10 text-purple-700 dark:text-purple-400",
    "bg-rose-500/10 text-rose-700 dark:text-rose-400",
    "bg-amber-500/10 text-amber-700 dark:text-amber-400",
  ];
  return palettes[hash % palettes.length];
}

export function uniqueCategories(exercises: { category?: string | null }[]): string[] {
  const set = new Set<string>();
  for (const ex of exercises) {
    const c = ex.category?.trim();
    if (c) set.add(c);
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}
