/**
 * Seed a QA "chaos" user with varied workout data to stress-test progression,
 * dashboard analytics, bodyweight logging, and session history.
 *
 * Requires SUPABASE_SERVICE_ROLE_KEY in .env.local (Dashboard → Settings → API).
 *
 *   npm run db:seed-chaos
 *
 * Login: qa-chaos@gym-diary.test / ChaosTest123!
 */

import { createClient } from "@supabase/supabase-js";
import { readFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { randomUUID } from "node:crypto";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");

const CHAOS_EMAIL = "qa-chaos@gym-diary.test";
const CHAOS_PASSWORD = "ChaosTest123!";
const CHAOS_DISPLAY_NAME = "QA Chaos User";

// ---------------------------------------------------------------------------
// Env
// ---------------------------------------------------------------------------

function loadEnvFile(path) {
  if (!existsSync(path)) return;
  for (const line of readFileSync(path, "utf8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (process.env[key] === undefined) process.env[key] = val;
  }
}

loadEnvFile(resolve(ROOT, ".env.local"));

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !serviceKey) {
  console.error(
    "\nMissing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.\n" +
      "Add SUPABASE_SERVICE_ROLE_KEY to .env.local (Supabase → Settings → API → service_role).\n"
  );
  process.exit(1);
}

const supabase = createClient(url, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function e1rm(weight, reps) {
  if (weight <= 0 || reps <= 0) return 0;
  return Math.round(weight * (1 + reps / 30) * 10) / 10;
}

function addDays(from, days) {
  const d = new Date(from);
  d.setDate(d.getDate() + days);
  return d;
}

function dateISO(d) {
  return d.toISOString().split("T")[0];
}

function atTime(d, hours, minutes = 0, seconds = 0) {
  const x = new Date(d);
  x.setHours(hours, minutes, seconds, 0);
  return x.toISOString();
}

function volumeKg(sets) {
  return sets.reduce((sum, s) => sum + s.weight * s.reps, 0);
}

function buildDraft(exercises) {
  return {
    exercises: exercises.map((ex) => ({
      exerciseId: ex.id,
      name: ex.name,
      category: ex.category,
      exerciseType: ex.type,
      completed: ex.completed ?? true,
      sets: ex.sets.map((s, i) => ({
        weight: s.weight,
        reps: s.reps,
        loggedAt: s.loggedAt ?? new Date().toISOString(),
      })),
    })),
  };
}

// ---------------------------------------------------------------------------
// Seed data definitions
// ---------------------------------------------------------------------------

const EXERCISE_DEFS = [
  {
    key: "bench",
    name: "Bench Press",
    category: "Push",
    type: "compound",
    notes: "Main barometer lift — full double-progression arc",
  },
  {
    key: "ohp",
    name: "Överhead Press™",
    category: "Push",
    type: "compound",
    notes: "Unicode name edge case",
  },
  {
    key: "dips",
    name: "Dips",
    category: "Push",
    type: "calisthenic",
    notes: null,
  },
  {
    key: "pullups",
    name: "Pull-ups",
    category: "Pull",
    type: "calisthenic",
    notes: "Bodyweight → added weight progression",
  },
  {
    key: "curl",
    name: "Cable Curl",
    category: "Arms",
    type: "isolation",
    notes: null,
  },
  {
    key: "lateral",
    name: "Lateral Raise",
    category: "Shoulders",
    type: "isolation",
    notes: null,
  },
  {
    key: "facepull",
    name: "Face Pull",
    category: "Pull",
    type: "isolation",
    notes: "Declining reps — tests down trend",
  },
  {
    key: "squat",
    name: "Barbell Squat",
    category: "Legs",
    type: "compound",
    notes: "Flat performance for 6 weeks",
  },
  {
    key: "rdl",
    name: "Romanian Deadlift",
    category: "Legs",
    type: "compound",
    notes: null,
  },
  {
    key: "mystery",
    name: "Mystery Move",
    category: "",
    type: "isolation",
    notes: "Single session only — establish phase",
  },
  {
    key: "longname",
    name: "Super Long Exercise Name That Should Truncate Cleanly In Narrow UI Panels",
    category: "Misc",
    type: "compound",
    notes: null,
  },
];

/** Push / Pull / Legs plan days */
const PLAN = {
  name: "Chaos QA Program",
  days: [
    {
      key: "push",
      name: "Push",
      focus: "Chest, shoulders, triceps",
      exerciseKeys: ["bench", "ohp", "dips", "lateral"],
    },
    {
      key: "pull",
      name: "Pull",
      focus: "Back, biceps, rear delts",
      exerciseKeys: ["pullups", "facepull", "curl"],
    },
    {
      key: "legs",
      name: "Legs",
      focus: "Quads, hamstrings, glutes",
      exerciseKeys: ["squat", "rdl", "longname"],
    },
    {
      key: "misc",
      name: "Misc Day",
      focus: "Edge cases",
      exerciseKeys: ["mystery"],
    },
  ],
};

/**
 * Each session: { dayKey, dayOffset, durationMin, blocks: [{ exKey, sets: [{w,r}] }] }
 * dayOffset = days before today
 */
function buildSessionTimeline() {
  const sessions = [];

  // --- Bench: warmup + working sets, double progression 60→65 kg ---
  const benchTimeline = [
    { d: 49, sets: [[60, 5], [60, 5], [60, 4]] },
    { d: 45, sets: [[60, 6], [60, 5], [60, 5]] },
    { d: 41, sets: [[60, 7], [60, 6], [60, 5]] },
    { d: 37, sets: [[40, 10], [60, 5], [80, 6], [80, 5], [80, 5]] }, // warmups
    { d: 33, sets: [[80, 7], [80, 6], [80, 6]] },
    { d: 29, sets: [[80, 8], [80, 7], [80, 6]] }, // first rep-max hit (compound max=8)
    { d: 25, sets: [[80, 8], [80, 8], [80, 7]] }, // confirm → progress_weight
    { d: 21, sets: [[85, 5], [85, 5], [85, 4]] }, // new load establish
    { d: 17, sets: [[85, 6], [85, 5], [85, 5]] },
    { d: 13, sets: [[85, 7], [85, 6], [85, 5]] },
    { d: 9, sets: [[85, 7], [85, 7], [85, 6]] },
    { d: 5, sets: [[85, 8], [85, 7], [85, 6]] }, // confirm pending
    { d: 1, sets: [[85, 8], [85, 8], [85, 7]] }, // latest push — confirm phase
  ];

  for (const row of benchTimeline) {
    sessions.push({
      dayKey: "push",
      dayOffset: row.d,
      durationMin: 52 + (row.d % 7),
      blocks: [
        { exKey: "bench", sets: row.sets.map(([w, r]) => ({ weight: w, reps: r })) },
        { exKey: "ohp", sets: [{ weight: 40, reps: 6 + (row.d % 3) }] },
        {
          exKey: "dips",
          sets:
            row.d > 25
              ? [{ weight: 0, reps: 10 }, { weight: 0, reps: 9 }]
              : [{ weight: 0, reps: 12 }, { weight: 0, reps: 11 }],
        },
        { exKey: "lateral", sets: [{ weight: 8, reps: 12 }, { weight: 8, reps: 11 }] },
      ],
    });
  }

  // --- Pull-ups: bodyweight rep build, then +2.5 kg ---
  const pullTimeline = [
    { d: 48, sets: [[0, 8], [0, 7]] },
    { d: 44, sets: [[0, 9], [0, 8], [0, 8]] },
    { d: 40, sets: [[0, 10], [0, 9], [0, 8]] },
    { d: 36, sets: [[0, 11], [0, 10], [0, 9]] },
    { d: 32, sets: [[0, 12], [0, 11], [0, 10]] }, // first max
    { d: 28, sets: [[0, 12], [0, 12], [0, 11]] }, // progress to added weight
    { d: 24, sets: [[2.5, 8], [2.5, 7], [2.5, 6]] },
    { d: 20, sets: [[2.5, 9], [2.5, 8], [2.5, 7]] },
    { d: 16, sets: [[2.5, 10], [2.5, 9], [2.5, 8]] },
    { d: 12, sets: [[5, 8], [5, 7], [5, 6]] }, // bumped added weight
    { d: 8, sets: [[5, 9], [5, 8], [5, 7]] },
    { d: 4, sets: [[5, 10], [5, 9], [5, 8]] },
    { d: 2, sets: [[5, 11], [5, 10], [5, 9]] },
  ];

  for (const row of pullTimeline) {
    sessions.push({
      dayKey: "pull",
      dayOffset: row.d,
      durationMin: 44 + (row.d % 5),
      blocks: [
        { exKey: "pullups", sets: row.sets.map(([w, r]) => ({ weight: w, reps: r })) },
        {
          exKey: "facepull",
          sets: [
            {
              weight: 15,
              reps: Math.min(15, Math.max(8, 15 - Math.floor((48 - row.d) / 4))),
            },
          ],
        },
        {
          exKey: "curl",
          sets: [
            { weight: 20, reps: 10 + (row.d % 4) },
            { weight: 20, reps: 10 + ((row.d + 1) % 4) },
          ],
        },
      ],
    });
  }

  // --- Legs: flat squat + normal RDL ---
  for (const d of [47, 43, 39, 35, 31, 27, 23, 19, 15, 11, 7, 3]) {
    sessions.push({
      dayKey: "legs",
      dayOffset: d,
      durationMin: 58,
      blocks: [
        { exKey: "squat", sets: [{ weight: 100, reps: 5 }, { weight: 100, reps: 5 }, { weight: 100, reps: 5 }] },
        { exKey: "rdl", sets: [{ weight: 80, reps: 8 }, { weight: 80, reps: 8 }] },
        { exKey: "longname", sets: [{ weight: 50, reps: 6 }] },
      ],
    });
  }

  // --- Mystery: single set ever ---
  sessions.push({
    dayKey: "misc",
    dayOffset: 30,
    durationMin: 12,
    blocks: [{ exKey: "mystery", sets: [{ weight: 12.5, reps: 15 }] }],
  });

  // --- Orphan logs (no session) — older legacy-style rows ---
  sessions.push({
    dayKey: null,
    dayOffset: 55,
    orphan: true,
    blocks: [
      { exKey: "curl", sets: [{ weight: 15, reps: 12 }] },
      { exKey: "bench", sets: [{ weight: 50, reps: 10 }] },
    ],
  });

  // --- Cancelled session (no logs) ---
  sessions.push({
    dayKey: "push",
    dayOffset: 0,
    cancelled: true,
    durationMin: 8,
    blocks: [{ exKey: "bench", sets: [{ weight: 85, reps: 3 }] }],
  });

  return sessions;
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function deleteChaosUser() {
  const { data, error } = await supabase.auth.admin.listUsers({ perPage: 1000 });
  if (error) throw new Error(`listUsers: ${error.message}`);
  const existing = data.users.find((u) => u.email === CHAOS_EMAIL);
  if (existing) {
    const { error: delErr } = await supabase.auth.admin.deleteUser(existing.id);
    if (delErr) throw new Error(`deleteUser: ${delErr.message}`);
    console.log("Removed existing chaos user.");
  }
}

async function main() {
  console.log("\n🧪 Seeding chaos QA user…\n");

  await deleteChaosUser();

  const { data: created, error: createErr } = await supabase.auth.admin.createUser({
    email: CHAOS_EMAIL,
    password: CHAOS_PASSWORD,
    email_confirm: true,
    user_metadata: { display_name: CHAOS_DISPLAY_NAME },
  });
  if (createErr) throw new Error(`createUser: ${createErr.message}`);

  const userId = created.user.id;
  console.log(`User: ${CHAOS_EMAIL} (${userId})`);

  await supabase
    .from("profiles")
    .update({
      display_name: CHAOS_DISPLAY_NAME,
      guidance_completed: ["dashboard", "exercises", "plan", "workout"],
    })
    .eq("id", userId);

  const exIds = {};
  const exerciseRows = EXERCISE_DEFS.map((def) => {
    const id = randomUUID();
    exIds[def.key] = id;
    return {
      id,
      user_id: userId,
      name: def.name,
      category: def.category,
      exercise_type: def.type,
      notes: def.notes,
    };
  });

  const { error: exErr } = await supabase.from("exercises").insert(exerciseRows);
  if (exErr) throw new Error(`exercises: ${exErr.message}`);
  console.log(`Exercises: ${exerciseRows.length}`);

  const planId = randomUUID();
  const { error: planErr } = await supabase.from("training_plans").insert({
    id: planId,
    user_id: userId,
    name: PLAN.name,
    is_active: true,
  });
  if (planErr) throw new Error(`training_plans: ${planErr.message}`);

  const dayIds = {};
  const dayRows = PLAN.days.map((day, i) => {
    const id = randomUUID();
    dayIds[day.key] = id;
    return {
      id,
      plan_id: planId,
      name: day.name,
      focus_muscles: day.focus,
      sort_order: i,
    };
  });

  const { error: dayErr } = await supabase.from("plan_days").insert(dayRows);
  if (dayErr) throw new Error(`plan_days: ${dayErr.message}`);

  const pdeRows = PLAN.days.flatMap((day) =>
    day.exerciseKeys.map((key, i) => ({
      plan_day_id: dayIds[day.key],
      exercise_id: exIds[key],
      sort_order: i,
    }))
  );

  const { error: pdeErr } = await supabase.from("plan_day_exercises").insert(pdeRows);
  if (pdeErr) throw new Error(`plan_day_exercises: ${pdeErr.message}`);
  console.log(`Plan: ${PLAN.name} (${PLAN.days.length} days)`);

  const today = new Date();
  today.setHours(12, 0, 0, 0);

  const timeline = buildSessionTimeline();
  let logCount = 0;
  let sessionCount = 0;

  for (const entry of timeline) {
    const workoutDate = dateISO(addDays(today, -entry.dayOffset));
    const startedAt = atTime(addDays(today, -entry.dayOffset), 9, 30);
    const finishedAt = atTime(
      addDays(today, -entry.dayOffset),
      9,
      30 + (entry.durationMin ?? 45)
    );

    const draftExercises = entry.blocks.map((block) => {
      const def = EXERCISE_DEFS.find((d) => d.key === block.exKey);
      return {
        id: exIds[block.exKey],
        name: def.name,
        category: def.category,
        type: def.type,
        sets: block.sets.map((s, i) => ({
          weight: s.weight,
          reps: s.reps,
          loggedAt: atTime(addDays(today, -entry.dayOffset), 9, 35 + i * 3),
        })),
      };
    });

    if (entry.orphan) {
      const rows = entry.blocks.flatMap((block) =>
        block.sets.map((s, i) => ({
          user_id: userId,
          exercise_id: exIds[block.exKey],
          weight: s.weight,
          reps: s.reps,
          sets: 1,
          date: workoutDate,
          estimated_1rm: e1rm(s.weight, s.reps),
          created_at: atTime(addDays(today, -entry.dayOffset), 8, i),
          workout_session_id: null,
        }))
      );
      const { error } = await supabase.from("workout_logs").insert(rows);
      if (error) throw new Error(`orphan logs: ${error.message}`);
      logCount += rows.length;
      continue;
    }

    const sessionId = randomUUID();
    const allSets = entry.blocks.flatMap((b) => b.sets);
    const totalSets = allSets.length;
    const totalVolume = volumeKg(allSets);

    const { error: sessErr } = await supabase.from("workout_sessions").insert({
      id: sessionId,
      user_id: userId,
      plan_day_id: entry.dayKey ? dayIds[entry.dayKey] : null,
      plan_day_name: entry.dayKey
        ? PLAN.days.find((d) => d.key === entry.dayKey).name
        : "Ad hoc",
      status: entry.cancelled ? "cancelled" : "completed",
      started_at: startedAt,
      finished_at: entry.cancelled ? null : finishedAt,
      duration_seconds: entry.cancelled ? null : entry.durationMin * 60,
      rest_timer_enabled: true,
      rest_seconds: 90,
      draft_state: buildDraft(draftExercises),
      total_sets: entry.cancelled ? null : totalSets,
      total_volume_kg: entry.cancelled ? null : totalVolume,
      workout_date: workoutDate,
      created_at: startedAt,
      updated_at: finishedAt ?? startedAt,
    });
    if (sessErr) throw new Error(`workout_sessions: ${sessErr.message}`);
    sessionCount += 1;

    if (entry.cancelled) continue;

    const logRows = entry.blocks.flatMap((block) =>
      block.sets.map((s, i) => ({
        user_id: userId,
        exercise_id: exIds[block.exKey],
        weight: s.weight,
        reps: s.reps,
        sets: 1,
        date: workoutDate,
        estimated_1rm: e1rm(s.weight, s.reps),
        workout_session_id: sessionId,
        created_at: atTime(addDays(today, -entry.dayOffset), 9, 35 + i * 3),
      }))
    );

    const { error: logErr } = await supabase.from("workout_logs").insert(logRows);
    if (logErr) throw new Error(`workout_logs: ${logErr.message}`);
    logCount += logRows.length;
  }

  console.log(`Sessions: ${sessionCount} (+ 1 cancelled, orphan logs)`);
  console.log(`Workout logs: ${logCount}`);

  console.log("\n✅ Chaos user ready.\n");
  console.log(`   Email:    ${CHAOS_EMAIL}`);
  console.log(`   Password: ${CHAOS_PASSWORD}`);
  console.log("\nScenarios baked in:");
  console.log("  • Bench: warmups + working sets, confirm phase at 85 kg");
  console.log("  • Pull-ups: bodyweight → +2.5 kg → +5 kg added");
  console.log("  • Squat: flat 100×5 for weeks (flat trend)");
  console.log("  • Face pull: declining reps");
  console.log("  • Mystery move: single-session establish");
  console.log("  • Unicode exercise name, empty category, long name");
  console.log("  • Orphan logs (no session), cancelled session");
  console.log("  • Push day history for post-workout comparison\n");
}

main().catch((err) => {
  console.error("\n❌ Seed failed:", err.message ?? err);
  process.exit(1);
});
