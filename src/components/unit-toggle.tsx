import { useUnit, type TemperatureUnit } from "@/contexts/unit-context";
import { cn } from "@/lib/utils";

const OPTIONS: Array<{ unit: TemperatureUnit; name: string }> = [
  { unit: "C", name: "Santigrat" },
  { unit: "F", name: "Fahrenhayt" }
];

export function UnitToggle() {
  const { unit, setUnit } = useUnit();
  return (
    <div role="group" aria-label="Sıcaklık birimi" className="flex rounded-lg border border-border p-0.5 text-xs font-medium">
      {OPTIONS.map((option) => (
        <button
          key={option.unit}
          type="button"
          aria-pressed={unit === option.unit}
          aria-label={option.name}
          onClick={() => setUnit(option.unit)}
          className={cn(
            "h-8 min-w-9 rounded-md px-2 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
            unit === option.unit ? "bg-secondary text-foreground" : "text-muted-foreground hover:text-foreground"
          )}
        >
          °{option.unit}
        </button>
      ))}
    </div>
  );
}
