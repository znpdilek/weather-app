import { CircleCheck, OctagonAlert, TriangleAlert, type LucideIcon } from "lucide-react";
import type { RiskLevel } from "@/lib/trip";
import { cn } from "@/lib/utils";

const LEVELS: Record<RiskLevel, { label: string; icon: LucideIcon; className: string }> = {
  0: { label: "Uygun", icon: CircleCheck, className: "text-emerald-400" },
  1: { label: "Dikkat", icon: TriangleAlert, className: "text-amber-400" },
  2: { label: "Zorlu", icon: OctagonAlert, className: "text-rose-400" }
};

/** Düzeyi renk, simge ve yazıyla birlikte gösterir. */
export function RiskBadge({ level, label }: { level: RiskLevel; label?: string }) {
  const { label: levelName, icon: Icon, className } = LEVELS[level];
  return (
    <span className={cn("inline-flex items-center gap-1 text-sm", className)}>
      <Icon className="h-4 w-4 shrink-0" aria-hidden />
      {label ?? levelName}
    </span>
  );
}
