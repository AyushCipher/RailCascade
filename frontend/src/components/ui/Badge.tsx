import clsx from "clsx";
import type { ReactNode } from "react";

export type RiskTone = "low" | "medium" | "high" | "critical";
type BadgeTone = RiskTone | "neutral";

interface BadgeProps {
  children: ReactNode;
  tone?: BadgeTone;
}

const TONE_CLASSES: Record<BadgeTone, string> = {
  low: "bg-emerald-500/10 text-emerald-400 ring-emerald-500/20",
  medium: "bg-amber-500/10 text-amber-400 ring-amber-500/20",
  high: "bg-red-500/10 text-red-400 ring-red-500/20",
  critical: "bg-red-700/20 text-red-300 ring-red-700/40",
  neutral: "bg-slate-500/10 text-slate-300 ring-slate-500/20",
};

export function riskTone(score: number): RiskTone {
  if (score >= 85) return "critical";
  if (score >= 70) return "high";
  if (score >= 40) return "medium";
  return "low";
}

export default function Badge({ children, tone = "neutral" }: BadgeProps) {
  return (
    <span
      className={clsx(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset",
        TONE_CLASSES[tone]
      )}
    >
      {children}
    </span>
  );
}
