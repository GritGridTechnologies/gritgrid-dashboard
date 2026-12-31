import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

type StatTone = "brand" | "warn" | "danger" | "navy" | "neutral";

export function StatCard({
  label,
  value,
  hint,
  icon,
  tone = "brand",
  delta,
  className,
  href,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon?: ReactNode;
  tone?: StatTone;
  delta?: { value: string; direction: "up" | "down"; isGood?: boolean };
  className?: string;
  href?: string;
}) {
  const iconTone: Record<StatTone, string> = {
    brand: "bg-brand/15 text-lavender ring-brand/25",
    warn: "bg-warn-soft text-warn ring-warn/25",
    danger: "bg-danger-soft text-danger ring-danger/25",
    navy: "bg-elevated text-accent ring-line",
    neutral: "bg-surface-2 text-muted ring-line",
  };

  const content = (
    <>
      <div className="flex items-start justify-between gap-3">
        <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">{label}</p>
        {icon ? (
          <span
            className={cn(
              "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ring-1 ring-inset transition-transform duration-200",
              iconTone[tone],
              href && "group-hover:scale-105",
            )}
          >
            {icon}
          </span>
        ) : null}
      </div>
      <div className="mt-2.5 flex items-center justify-between gap-2">
        <p className="min-w-0 truncate font-mono text-[26px] font-semibold leading-none tracking-tight text-ink">{value}</p>
        {href ? (
          <ArrowUpRight
            className="h-4 w-4 shrink-0 text-faint opacity-0 transition-all duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-lavender group-hover:opacity-100 group-focus-visible:opacity-100"
            aria-hidden="true"
          />
        ) : null}
      </div>
      <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs leading-relaxed text-muted">
        {delta ? (
          <span
            className={cn(
              "inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 font-semibold",
              delta.isGood === false ? "bg-danger-soft text-danger" : "bg-success-soft text-success",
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
    </>
  );

  const base =
    "panel-sheen group relative flex flex-col overflow-hidden rounded-xl border border-line bg-surface p-4 card-shadow";

  if (href) {
    return (
      <Link
        href={href}
        className={cn(
          base,
          "transition-[transform,border-color,box-shadow,background-color] duration-200 hover:-translate-y-0.5 hover:border-brand/45 hover:bg-surface-2/60 hover:shadow-glow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lavender focus-visible:ring-offset-2 focus-visible:ring-offset-canvas",
          className,
        )}
      >
        {content}
        <span
          className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-brand/50 to-transparent opacity-0 transition-opacity duration-200 group-hover:opacity-100"
          aria-hidden="true"
        />
      </Link>
    );
  }

  return <div className={cn(base, className)}>{content}</div>;
}
