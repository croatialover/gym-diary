"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { updateWeightUnit } from "@/app/actions/profile";
import {
  isWeightUnit,
  loadWeightUnitPreference,
  saveWeightUnitPreference,
  type WeightUnit,
} from "@/lib/weight-units";

interface WeightUnitContextValue {
  unit: WeightUnit;
  setUnit: (unit: WeightUnit) => void;
}

const WeightUnitContext = createContext<WeightUnitContextValue | null>(null);

interface WeightUnitProviderProps {
  initialUnit?: WeightUnit | string | null;
  children: ReactNode;
}

function resolveInitialUnit(initialUnit?: WeightUnit | string | null): WeightUnit {
  if (initialUnit && isWeightUnit(initialUnit)) return initialUnit;
  return loadWeightUnitPreference();
}

export function WeightUnitProvider({ initialUnit, children }: WeightUnitProviderProps) {
  const [unit, setUnitState] = useState<WeightUnit>(() => resolveInitialUnit(initialUnit));

  const setUnit = useCallback((next: WeightUnit) => {
    if (next === unit) return;
    setUnitState(next);
    saveWeightUnitPreference(next);
    void updateWeightUnit(next);
  }, [unit]);

  const value = useMemo(() => ({ unit, setUnit }), [unit, setUnit]);

  return (
    <WeightUnitContext.Provider value={value}>{children}</WeightUnitContext.Provider>
  );
}

export function useWeightUnit(): WeightUnitContextValue {
  const ctx = useContext(WeightUnitContext);
  if (!ctx) {
    throw new Error("useWeightUnit must be used within WeightUnitProvider");
  }
  return ctx;
}

export function useWeightDisplay() {
  const { unit } = useWeightUnit();
  return { unit };
}
