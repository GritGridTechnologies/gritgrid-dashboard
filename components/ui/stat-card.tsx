import type { ReactNode } from "react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

export function StatCard({
  label,
  value,
  hint,
  icon,
  tone = "brand",
  delta,
  className,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon?: ReactNode;
  tone?: "brand" | "warn" | "danger" | "navy" | "neutral";
  delta?: { value: string; direction: "up" | "down"; isGood?: boolean };
  className?: string;
}) {
  const iconTone: Record<string, string> = {
    brand: "bg-brand-soft text-brand-strong",
    warn: "bg-warn-soft text-warn",
    danger: "bg-danger-soft text-danger",
    navy: "bg-navy text-on-navy",
    neutral: "bg-surface-2 text-muted",
  };

  return (
    <div className={cn("rounded-xl border border-line bg-surface p-5 card-shadow", className)}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-semibold uppercase tracking-[0.08em] text-faint">{label}</p>
        {icon ? <span className={cn("flex h-8 w-8 items-center justify-center rounded-lg", iconTone[tone])}>{icon}</span> : null}
      </div>
      <p className="mt-3 font-mono text-2xl font-semibold tracking-tight text-ink">{value}</p>
      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted">
        {delta ? (
          <span
            className={cn(
              "inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 font-semibold",
              delta.isGood === false ? "bg-danger-soft text-danger" : "bg-brand-soft text-brand-strong",
            )}
          >
            {delta.direction === "up" ? (
              <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
            ) : (
              <ArrowDownRight className="h-3 w-3" aria-hidden="true" />
            )}
            {delta.value}
          </span>
        ) : null}
        {hint ? <span className="leading-relaxed">{hint}</span> : null}
      </div>
    </div>
  );
}
