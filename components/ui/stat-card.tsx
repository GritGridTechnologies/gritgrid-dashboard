import type { CSSProperties, ReactNode } from "react";
import Link from "next/link";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

export type StatTone =
  | "purple"
  | "brand"
  | "lavender"
  | "navy"
  | "teal"
  | "emerald"
  | "success"
  | "gold"
  | "warn"
  | "coral"
  | "danger"
  | "neutral";

const TONE_COLOR: Record<StatTone, string> = {
  purple: "#9b7bf7",
  brand: "#9b7bf7",
  lavender: "#96a6ff",
  navy: "#96a6ff",
  teal: "#52c7c2",
  emerald: "#48d597",
  success: "#48d597",
  gold: "#f1c06c",
  warn: "#f1c06c",
  coral: "#f98d7c",
  danger: "#f98d7c",
  neutral: "#9d92b0",
};

function Sparkline({ points }: { points: number[] }) {
  if (points.length < 2) return null;
  const width = 88;
  const height = 26;
  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = max - min || 1;
  const step = width / (points.length - 1);
  const coords = points.map((point, index) => ({
    x: index * step,
    y: height - ((point - min) / span) * (height - 4) - 2,
  }));
  const line = coords.map(({ x, y }, index) => `${index === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
  const area = `${line} L${width} ${height} L0 ${height} Z`;
  return (
    <svg viewBox={`0 0 ${width} ${height}`} width={width} height={height} className="shrink-0 overflow-visible" aria-hidden="true" focusable="false">
      <path d={area} style={{ fill: "var(--kpi)", fillOpacity: 0.14 }} />
      <path d={line} fill="none" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" style={{ stroke: "var(--kpi)" }} />
    </svg>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon,
  tone = "purple",
  delta,
  trend,
  meter,
  className,
  href,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon?: ReactNode;
  tone?: StatTone;
  delta?: { value: string; direction: "up" | "down"; isGood?: boolean };
  /** Recent readings, oldest first — rendered as a small accent sparkline when at least two points are present. */
  trend?: number[];
  /** 0–100 share of a real ratio, rendered as a slim accent meter along the bottom of the tile. */
  meter?: number;
  className?: string;
  href?: string;
}) {
  const style = { "--kpi": TONE_COLOR[tone] } as CSSProperties;
  const meterPct = typeof meter === "number" ? Math.max(0, Math.min(100, meter)) : undefined;

  const content = (
    <>
      <div className="flex items-start justify-between gap-3">
        <p className="min-w-0 pt-0.5 text-[10.5px] font-semibold uppercase tracking-[0.13em] text-muted">{label}</p>
        {icon ? (
          <span className="kpi-icon flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-[1.05]">
            {icon}
          </span>
        ) : null}
      </div>

      <div className="mt-3 flex items-end justify-between gap-3">
        <p className="min-w-0 truncate font-mono text-[27px] font-semibold leading-none tracking-[-0.01em] text-ink">{value}</p>
        {trend && trend.length > 1 ? (
          <Sparkline points={trend} />
        ) : href ? (
          <ArrowUpRight
            className="h-4 w-4 shrink-0 text-faint opacity-0 transition-all duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-lavender group-hover:opacity-100 group-focus-visible:opacity-100"
            aria-hidden="true"
          />
        ) : null}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px] leading-relaxed text-muted">
        {delta ? (
          <span
            className={cn(
              "inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[10.5px] font-semibold ring-1 ring-inset",
              delta.isGood === false
                ? "bg-danger/12 text-danger ring-danger/25"
                : "bg-success/12 text-success ring-success/25",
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

      {meterPct !== undefined ? (
        <div className="mt-auto pt-3.5" aria-hidden="true">
          <div className="h-1 w-full overflow-hidden rounded-full bg-white/[0.06]">
            <div
              className="h-full rounded-full"
              style={{
                width: `${meterPct}%`,
                background: "linear-gradient(90deg, color-mix(in oklab, var(--kpi) 50%, transparent), var(--kpi))",
              }}
            />
          </div>
        </div>
      ) : null}
    </>
  );

  const base = "kpi-card group relative flex flex-col overflow-hidden rounded-2xl border border-white/[0.07] p-4";

  if (href) {
    return (
      <Link
        href={href}
        style={style}
        className={cn(
          base,
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lavender focus-visible:ring-offset-2 focus-visible:ring-offset-canvas",
          className,
        )}
      >
        {content}
      </Link>
    );
  }

  return (
    <div style={style} className={cn(base, className)}>
      {content}
    </div>
  );
}
