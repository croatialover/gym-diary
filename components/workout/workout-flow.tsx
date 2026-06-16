"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Clock,
  Dumbbell,
  Timer,
  Trash2,
} from "lucide-react";
import {
  cancelWorkoutSession,
  completeWorkoutSession,
  migrateLocalWorkoutSession,
  startWorkoutSession,
  syncWorkoutSession,
} from "@/app/actions/workout-session";
import { addExerciseToDay } from "@/app/actions/plan";
import { WorkoutSessionSummaryContent } from "@/components/workout/workout-session-summary-content";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select";
import {
  DEFAULT_REST_SECONDS,
  clearSession,
  loadSession,
  type ActiveWorkoutSession,
  type SessionExercise,
} from "@/lib/workout-session";
import { WorkoutHistory } from "@/components/workout/workout-history";
import type { WorkoutSessionHistoryItem } from "@/lib/workout-session-db";
import type { TrainingPlanFull, PlanDayWithExercises } from "@/lib/workout-plan-types";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { MessageDialog } from "@/components/ui/message-dialog";
import { PickOrCreateExerciseDialog } from "@/components/exercises/pick-or-create-exercise-dialog";
import { ExerciseMaxStatsDisplay } from "@/components/exercises/exercise-max-stats";
import { ExerciseHistoryLink } from "@/components/exercises/exercise-history-link";
import { ActiveSessionExerciseItem } from "@/components/workout/active-session-exercise-item";
import { useWeightUnit } from "@/components/providers/weight-unit-provider";
import { ExerciseMetaBadges } from "@/components/exercises/exercise-badges";
import { ExerciseNotes } from "@/components/exercises/exercise-notes";
import { resolveExerciseNotes } from "@/lib/exercise-notes";
import type { Exercise, ExerciseMaxMap } from "@/lib/types";
import {
  formatWeightInputValue,
  fromDisplayWeight,
  toDisplayWeight,
} from "@/lib/weight-units";
import { formatWorkoutElapsed, getWorkoutElapsedMs } from "@/lib/workout-timer";
import type { WorkoutSummaryData } from "@/lib/workout-summary";
import { suggestNextPlanDay } from "@/lib/workout-analytics";

type Phase = "home" | "preflight" | "active" | "summary";

type StartWorkoutPayload = Omit<ActiveWorkoutSession, "id">;

async function persistExerciseToPlanDay(
  planDayId: string | null | undefined,
  exerciseId: string
) {
  if (!planDayId) return;
  const result = await addExerciseToDay(planDayId, exerciseId);
  if (result?.error && result.error !== "Exercise already on this day") {
    throw new Error(result.error);
  }
}

interface WorkoutFlowProps {
  plans: TrainingPlanFull[];
  exercises: Exercise[];
  exerciseMaxMap: ExerciseMaxMap;
  initialActiveSession: ActiveWorkoutSession | null;
  historySessions: WorkoutSessionHistoryItem[];
}

export function WorkoutFlow({
  plans,
  exercises: initialExercises,
  exerciseMaxMap,
  initialActiveSession,
  historySessions,
}: WorkoutFlowProps) {
  const router = useRouter();
  const [exercises, setExercises] = useState(initialExercises);
  const defaultPlanId =
    plans.find((p) => p.is_active)?.id ?? plans[0]?.id ?? "";
  const [selectedPlanId, setSelectedPlanId] = useState(defaultPlanId);
  const selectedPlan =
    plans.find((p) => p.id === selectedPlanId) ?? plans[0];
  const suggestedPlanDay = suggestNextPlanDay(
    selectedPlan,
    historySessions.map((session) => ({
      planDayId: session.planDayId,
      planDayName: session.planDayName,
      finishedAt: session.finishedAt,
    }))
  );
  const [ready, setReady] = useState(false);
  const [phase, setPhase] = useState<Phase>("home");
  const [session, setSession] = useState<ActiveWorkoutSession | null>(null);
  const [summary, setSummary] = useState<WorkoutSummaryData | null>(null);
  const [restRemaining, setRestRemaining] = useState(0);
  const [saveError, setSaveError] = useState<string | null>(null);
  const syncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sessionHydratedRef = useRef(false);

  useEffect(() => {
    if (sessionHydratedRef.current) return;
    sessionHydratedRef.current = true;

    let cancelled = false;

    async function init() {
      const local = loadSession();
      if (local) {
        const migrated = await migrateLocalWorkoutSession(local);
        if (!cancelled && migrated.session) {
          clearSession();
          setSession(migrated.session);
          setPhase("active");
          setReady(true);
          return;
        }
        if (!cancelled && migrated.error) {
          setSession(local);
          setPhase("active");
          setReady(true);
          return;
        }
      }

      if (!cancelled && initialActiveSession) {
        setSession(initialActiveSession);
        setPhase("active");
      }
      if (!cancelled) setReady(true);
    }

    void init();
    return () => {
      cancelled = true;
    };
  }, [initialActiveSession]);

  useEffect(() => {
    return () => {
      if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (restRemaining <= 0) return;
    const t = setInterval(() => {
      setRestRemaining((r) => Math.max(0, r - 1));
    }, 1000);
    return () => clearInterval(t);
  }, [restRemaining > 0]);

  const persist = useCallback((s: ActiveWorkoutSession, options?: { immediate?: boolean }) => {
    setSession(s);
    if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    if (options?.immediate) {
      void syncWorkoutSession(s);
      return;
    }
    syncTimerRef.current = setTimeout(() => {
      void syncWorkoutSession(s);
    }, 450);
  }, []);

  if (!ready) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Workout</CardTitle>
          <CardDescription>Loading session…</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  if (phase === "home") {
    return (
      <div className="space-y-4 pb-4">
        <Card className="w-full">
          <CardHeader className="text-center">
            <CardTitle>Workout</CardTitle>
            <CardDescription>
              Confirm your session, then log sets fast at the gym.
            </CardDescription>
          </CardHeader>
          <CardFooter>
            <Button
              size="lg"
              className="h-14 w-full text-lg"
              onClick={() => setPhase("preflight")}
            >
              <Dumbbell className="mr-2 h-5 w-5" />
              Start Workout
            </Button>
          </CardFooter>
        </Card>
        <WorkoutHistory sessions={historySessions} />
      </div>
    );
  }

  if (phase === "preflight") {
    return (
      <>
        <PreflightScreen
          plans={plans}
          plan={selectedPlan}
          selectedPlanId={selectedPlanId}
          suggestedPlanDay={suggestedPlanDay}
          onPlanChange={setSelectedPlanId}
          exercises={exercises}
          exerciseMaxMap={exerciseMaxMap}
          onExerciseCreated={(exercise) =>
            setExercises((prev) =>
              [...prev, exercise].sort((a, b) => a.name.localeCompare(b.name))
            )
          }
          onBack={() => setPhase("home")}
          onStart={async (payload) => {
            setSaveError(null);
            const result = await startWorkoutSession({
              planDayId: payload.planDayId,
              planDayName: payload.planDayName,
              startedAt: payload.startedAt,
              restTimerEnabled: payload.restTimerEnabled,
              restSeconds: payload.restSeconds,
              exercises: payload.exercises,
            });
            if (result?.error) {
              setSaveError(result.error);
              return;
            }
            if (result.session) {
              setSession(result.session);
              setPhase("active");
              router.refresh();
            }
          }}
        />
        <MessageDialog
          open={!!saveError}
          onOpenChange={(open) => !open && setSaveError(null)}
          title="Could not start workout"
          description={saveError ?? ""}
        />
      </>
    );
  }

  if (phase === "summary" && summary) {
    return (
      <WorkoutSummaryScreen
        summary={summary}
        onDone={() => {
          setSummary(null);
          setPhase("home");
          router.refresh();
        }}
      />
    );
  }

  if (!session) return null;

  return (
    <>
      <ActiveSessionScreen
        session={session}
        exercises={exercises}
        exerciseMaxMap={exerciseMaxMap}
        onExerciseCreated={(exercise) =>
          setExercises((prev) =>
            [...prev, exercise].sort((a, b) => a.name.localeCompare(b.name))
          )
        }
        restRemaining={restRemaining}
        onSessionChange={persist}
        onRestStart={(seconds) => setRestRemaining(seconds)}
        onCancel={async () => {
          if (!session) return false;
          const result = await cancelWorkoutSession(session.id);
          if (result?.error) {
            setSaveError(result.error);
            return false;
          }
          setSession(null);
          setPhase("home");
          router.refresh();
          return true;
        }}
        onFinish={async () => {
          const finishedAt = new Date().toISOString();
          const result = await completeWorkoutSession(session, finishedAt);
          if (result?.error) {
            setSaveError(result.error);
            return;
          }
          if (result.summary) setSummary(result.summary);
          setSession(null);
          setPhase("summary");
          router.refresh();
        }}
      />
      <MessageDialog
        open={!!saveError}
        onOpenChange={(open) => !open && setSaveError(null)}
        title="Could not save workout"
        description={saveError ?? ""}
      />
    </>
  );
}

function PreflightScreen({
  plans,
  plan,
  selectedPlanId,
  suggestedPlanDay,
  onPlanChange,
  exercises,
  exerciseMaxMap,
  onExerciseCreated,
  onBack,
  onStart,
}: {
  plans: TrainingPlanFull[];
  plan: TrainingPlanFull;
  selectedPlanId: string;
  suggestedPlanDay: PlanDayWithExercises | null;
  onPlanChange: (planId: string) => void;
  exercises: Exercise[];
  exerciseMaxMap: ExerciseMaxMap;
  onExerciseCreated: (exercise: Exercise) => void;
  onBack: () => void;
  onStart: (payload: StartWorkoutPayload) => Promise<void>;
}) {
  const [selectedDayId, setSelectedDayId] = useState(plan.plan_days[0]?.id ?? "");
  const [sessionExercises, setSessionExercises] = useState<SessionExercise[]>([]);
  const [restTimerEnabled, setRestTimerEnabled] = useState(true);
  const [restSeconds, setRestSeconds] = useState(DEFAULT_REST_SECONDS);
  const [validationMessage, setValidationMessage] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);

  const selectedDay = plan.plan_days.find((d) => d.id === selectedDayId);

  useEffect(() => {
    setSelectedDayId(plan.plan_days[0]?.id ?? "");
  }, [plan.id]);

  useEffect(() => {
    if (!selectedDay) return;
    setSessionExercises(
      selectedDay.plan_day_exercises.map((pde) => ({
        exerciseId: pde.exercise_id,
        name: pde.exercises?.name ?? "Unknown",
        category: pde.exercises?.category ?? "",
        exerciseType:
          exercises.find((e) => e.id === pde.exercise_id)?.exercise_type ??
          "compound",
        notes: exercises.find((e) => e.id === pde.exercise_id)?.notes ?? null,
        completed: false,
        sets: [],
      }))
    );
  }, [selectedDayId, selectedDay, exercises]);

  function removeExercise(exerciseId: string) {
    setSessionExercises((prev) => prev.filter((e) => e.exerciseId !== exerciseId));
  }

  async function addSessionExercise(exercise: Exercise) {
    if (sessionExercises.some((e) => e.exerciseId === exercise.id)) return;
    await persistExerciseToPlanDay(selectedDayId, exercise.id);
    setSessionExercises((prev) => [
      ...prev,
      {
        exerciseId: exercise.id,
        name: exercise.name,
        category: exercise.category,
        exerciseType: exercise.exercise_type,
        notes: exercise.notes ?? null,
        completed: false,
        sets: [],
      },
    ]);
  }

  async function handleStart() {
    if (sessionExercises.length === 0) {
      setValidationMessage("Add at least one exercise before starting.");
      return;
    }
    setStarting(true);
    try {
      await onStart({
        planDayId: selectedDayId,
        planDayName: selectedDay?.name ?? "Workout",
        startedAt: new Date().toISOString(),
        restTimerEnabled,
        restSeconds,
        exercises: sessionExercises,
      });
    } finally {
      setStarting(false);
    }
  }

  const sessionExerciseIds = sessionExercises.map((e) => e.exerciseId);

  return (
    <div className="space-y-4 pb-4">
      <Button variant="ghost" size="sm" onClick={onBack}>
        <ArrowLeft className="mr-1 h-4 w-4" />
        Back
      </Button>

      <Card>
        <CardHeader>
          <CardTitle>Pre-flight check</CardTitle>
          <CardDescription>
            Pick your plan and day, tweak the list, then go.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="workout-plan">Training plan</Label>
            <Select
              value={selectedPlanId}
              onValueChange={(value) => value && onPlanChange(value)}
            >
              <SelectTrigger id="workout-plan" className="h-11 w-full">
                <span className="truncate">
                  {plans.find((p) => p.id === selectedPlanId)?.name ?? "Select plan"}
                </span>
              </SelectTrigger>
              <SelectContent>
                {plans.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name} ({p.plan_days.length} day{p.plan_days.length !== 1 ? "s" : ""})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="workout-day">Plan day</Label>
            <Select
              value={selectedDayId}
              onValueChange={(value) => value && setSelectedDayId(value)}
              disabled={plan.plan_days.length === 0}
            >
              <SelectTrigger id="workout-day" className="h-11 w-full">
                <span className="truncate">
                  {selectedDay?.name ?? "Select day"}
                </span>
              </SelectTrigger>
              <SelectContent>
                {plan.plan_days.map((day) => (
                  <SelectItem key={day.id} value={day.id}>
                    {day.name}
                    {day.focus_muscles ? ` · ${day.focus_muscles}` : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {suggestedPlanDay && (
              <p className="rounded-lg border border-primary/15 bg-primary/[0.04] px-3 py-2 text-xs leading-relaxed text-muted-foreground">
                Suggested next in rotation:{" "}
                <span className="font-medium text-foreground">
                  {suggestedPlanDay.name}
                </span>
                {suggestedPlanDay.focus_muscles
                  ? ` · ${suggestedPlanDay.focus_muscles}`
                  : ""}
              </p>
            )}
            {selectedDay?.focus_muscles && (
              <p className="text-xs text-muted-foreground">{selectedDay.focus_muscles}</p>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">
            Exercises for today ({sessionExercises.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {sessionExercises.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No exercises on this day yet — add one below.
            </p>
          ) : (
            <ul className="space-y-2">
              {sessionExercises.map((ex) => (
                <li
                  key={ex.exerciseId}
                  className="flex items-center justify-between gap-2 rounded-lg border bg-muted/20 px-3 py-3"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-medium leading-snug">{ex.name}</p>
                    <ExerciseMetaBadges
                      exerciseType={ex.exerciseType}
                      category={ex.category}
                      className="mt-1"
                    />
                    <ExerciseNotes
                      notes={resolveExerciseNotes(ex, exercises)}
                      className="mt-1"
                    />
                    <ExerciseMaxStatsDisplay
                      stats={exerciseMaxMap[ex.exerciseId]}
                      className="mt-1"
                      showProgress
                    />
                  </div>
                  <ExerciseHistoryLink
                    exerciseId={ex.exerciseId}
                    name={ex.name}
                    category={ex.category}
                    className="h-8 w-8"
                  />
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-9 w-9 text-destructive"
                    onClick={() => removeExercise(ex.exerciseId)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </li>
              ))}
            </ul>
          )}
          <PickOrCreateExerciseDialog
            title="Add exercise"
            description="Pick from your stockpile or create a new exercise — it will be saved to this plan day too."
            exercises={exercises}
            excludedExerciseIds={sessionExerciseIds}
            onExerciseCreated={onExerciseCreated}
            onSelect={addSessionExercise}
            triggerLabel="Add exercise"
            triggerVariant="outline"
            triggerClassName="h-11 w-full"
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Rest timer</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <label className="flex min-h-[52px] cursor-pointer items-center gap-3 rounded-lg border bg-muted/20 p-4">
            <input
              type="checkbox"
              checked={restTimerEnabled}
              onChange={(e) => setRestTimerEnabled(e.target.checked)}
              className="h-5 w-5"
            />
            <div>
              <p className="font-medium">Countdown between sets</p>
              <p className="text-xs text-muted-foreground">
                Starts after each logged set
              </p>
            </div>
          </label>
          {restTimerEnabled && (
            <div className="space-y-2">
              <Label htmlFor="rest-secs">Rest duration (seconds)</Label>
              <Input
                id="rest-secs"
                type="number"
                min={15}
                max={600}
                value={restSeconds}
                onChange={(e) =>
                  setRestSeconds(parseInt(e.target.value, 10) || DEFAULT_REST_SECONDS)
                }
                className="h-11"
              />
            </div>
          )}
        </CardContent>
        <CardFooter>
          <Button size="lg" className="h-14 w-full text-lg" onClick={handleStart} disabled={starting}>
            {starting ? "Starting…" : "Let's Go"}
          </Button>
        </CardFooter>
      </Card>

      <MessageDialog
        open={!!validationMessage}
        onOpenChange={(open) => !open && setValidationMessage(null)}
        title="Almost there"
        description={validationMessage ?? ""}
      />
    </div>
  );
}

function ActiveSessionScreen({
  session,
  exercises,
  exerciseMaxMap,
  onExerciseCreated,
  restRemaining,
  onSessionChange,
  onRestStart,
  onCancel,
  onFinish,
}: {
  session: ActiveWorkoutSession;
  exercises: Exercise[];
  exerciseMaxMap: ExerciseMaxMap;
  onExerciseCreated: (exercise: Exercise) => void;
  restRemaining: number;
  onSessionChange: (s: ActiveWorkoutSession, options?: { immediate?: boolean }) => void;
  onRestStart: (seconds: number) => void;
  onCancel: () => void | boolean | Promise<void | boolean>;
  onFinish: () => void;
}) {
  const [activeExerciseId, setActiveExerciseId] = useState<string | null>(null);
  const [weight, setWeight] = useState("");
  const [reps, setReps] = useState("");
  const { unit: weightUnit } = useWeightUnit();
  const prevWeightUnitRef = useRef(weightUnit);
  const weightInputRef = useRef(weight);
  weightInputRef.current = weight;
  const [cancelOpen, setCancelOpen] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(() => getWorkoutElapsedMs(session.startedAt));

  const startedCount = session.exercises.filter((e) => e.sets.length > 0).length;
  const totalCount = session.exercises.length;

  useEffect(() => {
    setElapsedMs(getWorkoutElapsedMs(session.startedAt));
    const t = setInterval(() => {
      setElapsedMs(getWorkoutElapsedMs(session.startedAt));
    }, 1000);
    return () => clearInterval(t);
  }, [session.startedAt]);

  useEffect(() => {
    if (
      activeExerciseId &&
      !session.exercises.some((e) => e.exerciseId === activeExerciseId)
    ) {
      setActiveExerciseId(null);
    }
  }, [session.exercises, activeExerciseId]);

  useEffect(() => {
    setWeight("");
    setReps("");
  }, [activeExerciseId]);

  useEffect(() => {
    const prev = prevWeightUnitRef.current;
    if (prev === weightUnit) return;
    const current = weightInputRef.current;
    if (current.trim()) {
      const parsed = parseFloat(current);
      if (!isNaN(parsed)) {
        const kg = fromDisplayWeight(parsed, prev);
        setWeight(formatWeightInputValue(toDisplayWeight(kg, weightUnit)));
      }
    }
    prevWeightUnitRef.current = weightUnit;
  }, [weightUnit]);

  const activeEx = session.exercises.find((e) => e.exerciseId === activeExerciseId);
  const activeExerciseMeta = exercises.find((e) => e.id === activeEx?.exerciseId);
  const isCalisthenic = activeExerciseMeta?.exercise_type === "calisthenic";
  const allDone = session.exercises.every((e) => e.completed || e.sets.length > 0);

  function logSet() {
    if (!activeEx) return;
    const r = parseInt(reps, 10);
    let wKg: number;

    if (isCalisthenic && weight.trim() === "") {
      wKg = 0;
    } else {
      const wDisplay = parseFloat(weight);
      if (isCalisthenic) {
        if (isNaN(wDisplay) || wDisplay < 0 || isNaN(r) || r <= 0) return;
      } else if (isNaN(wDisplay) || wDisplay <= 0 || isNaN(r) || r <= 0) {
        return;
      }
      wKg = fromDisplayWeight(wDisplay, weightUnit);
    }

    if (isNaN(r) || r <= 0) return;

    const updated: ActiveWorkoutSession = {
      ...session,
      exercises: session.exercises.map((e) =>
        e.exerciseId === activeExerciseId
          ? {
              ...e,
              sets: [...e.sets, { weight: wKg, reps: r, loggedAt: new Date().toISOString() }],
            }
          : e
      ),
    };
    onSessionChange(updated, { immediate: true });
    setWeight("");
    setReps("");
    if (session.restTimerEnabled) {
      onRestStart(session.restSeconds);
    }
  }

  function toggleComplete(exerciseId: string) {
    onSessionChange({
      ...session,
      exercises: session.exercises.map((e) =>
        e.exerciseId === exerciseId ? { ...e, completed: !e.completed } : e
      ),
    });
  }

  async function addMidSession(exercise: Exercise) {
    if (session.exercises.some((e) => e.exerciseId === exercise.id)) return;
    await persistExerciseToPlanDay(session.planDayId, exercise.id);
    const updated: ActiveWorkoutSession = {
      ...session,
      exercises: [
        ...session.exercises,
        {
          exerciseId: exercise.id,
          name: exercise.name,
          category: exercise.category,
          exerciseType: exercise.exercise_type,
          notes: exercise.notes ?? null,
          completed: false,
          sets: [],
        },
      ],
    };
    onSessionChange(updated, { immediate: true });
    setActiveExerciseId(exercise.id);
  }

  function deleteSet(exerciseId: string, setIndex: number) {
    onSessionChange(
      {
        ...session,
        exercises: session.exercises.map((e) =>
          e.exerciseId === exerciseId
            ? { ...e, sets: e.sets.filter((_, i) => i !== setIndex) }
            : e
        ),
      },
      { immediate: true }
    );
  }

  function updateSet(exerciseId: string, setIndex: number, weightKg: number, reps: number) {
    onSessionChange(
      {
        ...session,
        exercises: session.exercises.map((e) =>
          e.exerciseId === exerciseId
            ? {
                ...e,
                sets: e.sets.map((s, i) =>
                  i === setIndex ? { ...s, weight: weightKg, reps } : s
                ),
              }
            : e
        ),
      },
      { immediate: true }
    );
  }

  function removeFromWorkout(exerciseId: string) {
    if (session.exercises.length <= 1) return;
    const remaining = session.exercises.filter((e) => e.exerciseId !== exerciseId);
    onSessionChange({ ...session, exercises: remaining });
    if (activeExerciseId === exerciseId) {
      setActiveExerciseId(null);
    }
  }

  const sessionExerciseIds = session.exercises.map((e) => e.exerciseId);

  return (
    <div className="space-y-4 pb-4">
      <Card className="sticky top-18 z-20 border-b shadow-sm">
        <div className="space-y-2 px-4 py-3">
          <div className="flex items-center gap-2">
            <div className="min-w-0 flex-1">
              <p className="truncate text-base font-semibold leading-tight">
                {session.planDayName}
              </p>
              <p className="text-xs text-muted-foreground whitespace-nowrap">
                {startedCount} / {totalCount} started
              </p>
            </div>
            <PickOrCreateExerciseDialog
              title="Add exercise"
              description="Pick from your stockpile or create a new exercise — it will be saved to this plan day too."
              exercises={exercises}
              excludedExerciseIds={sessionExerciseIds}
              onExerciseCreated={onExerciseCreated}
              onSelect={addMidSession}
              triggerLabel="Add"
              triggerVariant="outline"
              triggerClassName="h-9 w-auto shrink-0 px-3"
            />
          </div>

          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 rounded-lg border bg-muted/30 px-3 py-2 text-sm">
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <Timer className="h-4 w-4 shrink-0 text-primary" />
              <span className="text-lg font-bold tabular-nums leading-none">
                {formatWorkoutElapsed(elapsedMs)}
              </span>
              <span className="text-muted-foreground">workout</span>
            </span>
            {restRemaining > 0 && (
              <>
                <span className="text-muted-foreground">·</span>
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-primary">
                  <Clock className="h-4 w-4 shrink-0" />
                  <span className="text-lg font-bold tabular-nums leading-none">
                    {restRemaining}s
                  </span>
                  <span>rest</span>
                </span>
              </>
            )}
          </div>
        </div>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Exercises</CardTitle>
          <CardDescription>Tap an exercise to log sets</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-2">
          {session.exercises.map((ex) => (
            <ActiveSessionExerciseItem
              key={ex.exerciseId}
              exercise={ex}
              exercises={exercises}
              exerciseMaxMap={exerciseMaxMap}
              isActive={activeExerciseId === ex.exerciseId}
              canRemove={session.exercises.length > 1}
              weight={activeExerciseId === ex.exerciseId ? weight : ""}
              reps={activeExerciseId === ex.exerciseId ? reps : ""}
              onSelect={() =>
                setActiveExerciseId((current) =>
                  current === ex.exerciseId ? null : ex.exerciseId
                )
              }
              onWeightChange={setWeight}
              onRepsChange={setReps}
              onLogSet={logSet}
              onUpdateSet={(setIndex, weightKg, reps) =>
                updateSet(ex.exerciseId, setIndex, weightKg, reps)
              }
              onDeleteSet={(setIndex) => deleteSet(ex.exerciseId, setIndex)}
              onToggleComplete={() => toggleComplete(ex.exerciseId)}
              onRemove={() => removeFromWorkout(ex.exerciseId)}
            />
          ))}
        </CardContent>
      </Card>

      <Card className="pt-0">
        <CardFooter className="flex flex-col gap-2 p-4">
          <Button
            size="lg"
            variant="secondary"
            className="h-14 w-full text-lg"
            disabled={
              !allDone && session.exercises.every((e) => e.sets.length === 0)
            }
            onClick={onFinish}
          >
            Finish &amp; Save Workout
          </Button>
          <Button
            variant="outline"
            className="h-11 w-full text-destructive hover:bg-destructive/5 hover:text-destructive"
            onClick={() => setCancelOpen(true)}
          >
            Cancel workout
          </Button>
        </CardFooter>
      </Card>

      <ConfirmDialog
        open={cancelOpen}
        onOpenChange={setCancelOpen}
        title="Cancel workout?"
        description="Your in-progress sets will be lost and won't be saved."
        confirmLabel="Cancel workout"
        onConfirm={onCancel}
      />
    </div>
  );
}

function WorkoutSummaryScreen({
  summary,
  onDone,
}: {
  summary: WorkoutSummaryData;
  onDone: () => void;
}) {
  return (
    <div className="space-y-4 pb-4">
      <Card>
        <CardHeader className="text-center">
          <CardTitle>Workout complete</CardTitle>
          <CardDescription>{summary.planDayName}</CardDescription>
        </CardHeader>
        <CardContent>
          <WorkoutSessionSummaryContent summary={summary} />
        </CardContent>
        <CardFooter>
          <Button size="lg" className="h-14 w-full text-lg" onClick={onDone}>
            Back to dashboard
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
