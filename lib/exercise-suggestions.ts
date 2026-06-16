export interface ExerciseSuggestion {
  name: string;
  category: string;
}

export const EXERCISE_SUGGESTIONS: ExerciseSuggestion[] = [
  { name: "Bench Press", category: "Chest" },
  { name: "Incline Bench Press", category: "Chest" },
  { name: "Dumbbell Fly", category: "Chest" },
  { name: "Cable Crossover", category: "Chest" },
  { name: "Push-Up", category: "Chest" },
  { name: "Deadlift", category: "Back" },
  { name: "Barbell Row", category: "Back" },
  { name: "Pull-Up", category: "Back" },
  { name: "Lat Pulldown", category: "Back" },
  { name: "Seated Cable Row", category: "Back" },
  { name: "Overhead Press", category: "Shoulders" },
  { name: "Lateral Raise", category: "Shoulders" },
  { name: "Face Pull", category: "Shoulders" },
  { name: "Barbell Curl", category: "Arms" },
  { name: "Hammer Curl", category: "Arms" },
  { name: "Tricep Pushdown", category: "Arms" },
  { name: "Skull Crusher", category: "Arms" },
  { name: "Squat", category: "Legs" },
  { name: "Front Squat", category: "Legs" },
  { name: "Romanian Deadlift", category: "Legs" },
  { name: "Leg Press", category: "Legs" },
  { name: "Leg Curl", category: "Legs" },
  { name: "Leg Extension", category: "Legs" },
  { name: "Calf Raise", category: "Legs" },
  { name: "Plank", category: "Core" },
  { name: "Hanging Leg Raise", category: "Core" },
  { name: "Cable Crunch", category: "Core" },
];

export const EXERCISE_CATEGORIES = [
  "Chest",
  "Back",
  "Shoulders",
  "Arms",
  "Legs",
  "Core",
  "General",
] as const;

export function groupSuggestionsByCategory() {
  const grouped = new Map<string, ExerciseSuggestion[]>();
  for (const item of EXERCISE_SUGGESTIONS) {
    const list = grouped.get(item.category) ?? [];
    list.push(item);
    grouped.set(item.category, list);
  }
  return grouped;
}
