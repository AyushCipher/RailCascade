import type { LucideIcon } from "lucide-react";
import clsx from "clsx";

interface StatCardProps {
  label: string;
  value: string | number;
  icon?: LucideIcon;
  trend?: {
    value: string;
    direction: "up" | "down" | "flat";
  };
  accent?: "sky" | "emerald" | "amber" | "red";
}

const ACCENT_CLASSES: Record<NonNullable<StatCardProps["accent"]>, string> = {
  sky: "text-sky-400 bg-sky-500/10",
  emerald: "text-emerald-400 bg-emerald-500/10",
  amber: "text-amber-400 bg-amber-500/10",
  red: "text-red-400 bg-red-500/10",
};

const TREND_CLASSES: Record<NonNullable<StatCardProps["trend"]>["direction"], string> = {
  up: "text-red-400",
  down: "text-emerald-400",
  flat: "text-slate-400",
};

export default function StatCard({
  label,
  value,
  icon: Icon,
  trend,
  accent = "sky",
}: StatCardProps) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
      <div className="flex items-start justify-between">
        <p className="text-sm text-slate-400">{label}</p>
        {Icon && (
          <span className={clsx("rounded-lg p-2", ACCENT_CLASSES[accent])}>
            <Icon className="h-4 w-4" />
          </span>
        )}
      </div>
      <p className="mt-2 text-2xl font-semibold text-slate-100">{value}</p>
      {trend && (
        <p className={clsx("mt-1 text-xs font-medium", TREND_CLASSES[trend.direction])}>
          {trend.value}
        </p>
      )}
    </div>
  );
}
