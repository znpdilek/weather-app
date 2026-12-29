import { createContext, useContext, useState, type ReactNode } from "react";

export type TemperatureUnit = "C" | "F";

interface UnitContextValue {
  unit: TemperatureUnit;
  setUnit: (unit: TemperatureUnit) => void;
  /** Santigrat değeri seçili birime çevirir (yuvarlamadan). */
  convert: (celsius: number) => number;
  /** Seçili birimde, örn. "8°" */
  format: (celsius: number) => string;
}

const STORAGE_KEY = "temperature-unit";
const UnitContext = createContext<UnitContextValue | undefined>(undefined);

function readStoredUnit(): TemperatureUnit {
  try {
    return localStorage.getItem(STORAGE_KEY) === "F" ? "F" : "C";
  } catch {
    return "C";
  }
}

export function UnitProvider({ children }: { children: ReactNode }) {
  const [unit, setUnitState] = useState(readStoredUnit);

  const setUnit = (next: TemperatureUnit) => {
    setUnitState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Depolama kapalıysa seçim yalnızca bu oturumda geçerli olur.
    }
  };

  const convert = (celsius: number) => (unit === "F" ? celsius * 1.8 + 32 : celsius);
  const format = (celsius: number) => `${Math.round(convert(celsius)) || 0}°`;

  return <UnitContext.Provider value={{ unit, setUnit, convert, format }}>{children}</UnitContext.Provider>;
}

export function useUnit() {
  const ctx = useContext(UnitContext);
  if (!ctx) throw new Error("useUnit, UnitProvider içinde kullanılmalı");
  return ctx;
}
