"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { cn } from "@/lib/utils";

const COLORS = {
  primary: "#9565F5",
  accent: "#B18AFF",
  lavender: "#D2C1FF",
  progress: "#7AA7FF",
  success: "#4FD1A1",
  warn: "#F0B45E",
  danger: "#F27A83",
  muted: "#6E6482",
  grid: "#2E2542",
  axis: "#A69BB8",
  tooltipBg: "#2B2240",
  tooltipBorder: "#382C4D",
  ink: "#F6F2FC",
};

const SERIES_FALLBACK = [COLORS.primary, COLORS.accent, COLORS.progress, COLORS.warn, COLORS.success, COLORS.danger];

const NAME_COLORS: Record<string, string> = {
  backlog: COLORS.muted,
  todo: COLORS.accent,
  "in progress": COLORS.progress,
  review: COLORS.warn,
  done: COLORS.success,
  queued: COLORS.muted,
  sent: COLORS.progress,
  delivered: COLORS.primary,
  read: COLORS.accent,
  failed: COLORS.danger,
  present: COLORS.success,
  late: COLORS.warn,
  remote: COLORS.accent,
  "on leave": COLORS.lavender,
  absent: COLORS.danger,
};

function seriesColor(name: string, index: number): string {
  return NAME_COLORS[name.trim().toLowerCase()] ?? SERIES_FALLBACK[index % SERIES_FALLBACK.length];
}

const TOOLTIP_STYLE = {
  borderRadius: 10,
  border: `1px solid ${COLORS.tooltipBorder}`,
  backgroundColor: COLORS.tooltipBg,
  boxShadow: "0 18px 40px -16px rgba(4,2,9,0.85)",
  fontSize: 12,
  color: COLORS.ink,
  padding: "8px 10px",
};
const TOOLTIP_LABEL_STYLE = { color: COLORS.lavender, fontWeight: 600, marginBottom: 2 };
const TOOLTIP_ITEM_STYLE = { color: COLORS.ink };
const AXIS_TICK = { fontSize: 11, fill: COLORS.axis };
const CURSOR_FILL = "rgba(149,101,245,0.10)";

function shortDate(value: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return `${value.slice(8, 10)}/${value.slice(5, 7)}`;
  return value;
}

export function AttendanceTrendChart({ data }: { data: { date: string; presentPct: number }[] }) {
  return (
    <div className="h-56 w-full" role="img" aria-label="Attendance rate trend across recent working days">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 10, left: -2, bottom: 0 }}>
          <defs>
            <linearGradient id="attendanceFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={COLORS.primary} stopOpacity={0.42} />
              <stop offset="60%" stopColor={COLORS.primary} stopOpacity={0.12} />
              <stop offset="100%" stopColor={COLORS.primary} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 4" stroke={COLORS.grid} vertical={false} />
          <XAxis dataKey="date" tickFormatter={shortDate} tick={AXIS_TICK} axisLine={false} tickLine={false} tickMargin={8} />
          <YAxis domain={[0, 100]} tickFormatter={(v: number) => `${v}%`} tick={AXIS_TICK} axisLine={false} tickLine={false} width={46} />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            labelStyle={TOOLTIP_LABEL_STYLE}
            itemStyle={TOOLTIP_ITEM_STYLE}
            formatter={(value) => [`${value}%`, "Attendance"]}
            labelFormatter={(label) => shortDate(String(label))}
            cursor={{ stroke: COLORS.accent, strokeOpacity: 0.35, strokeDasharray: "4 4" }}
          />
          <Area
            type="monotone"
            dataKey="presentPct"
            stroke={COLORS.accent}
            strokeWidth={2.25}
            fill="url(#attendanceFill)"
            activeDot={{ r: 4, fill: COLORS.lavender, stroke: COLORS.primary, strokeWidth: 2 }}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function SimpleBarChart({
  data,
  color = COLORS.primary,
  unit,
  ariaLabel,
}: {
  data: { name: string; value: number }[];
  color?: string;
  unit?: string;
  ariaLabel: string;
}) {
  const gradientId = `barFill-${ariaLabel.replace(/[^a-zA-Z0-9]/g, "")}`;
  return (
    <div className="h-56 w-full" role="img" aria-label={ariaLabel}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -6, bottom: 0 }}>
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={COLORS.accent} />
              <stop offset="100%" stopColor={color} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 4" stroke={COLORS.grid} vertical={false} />
          <XAxis dataKey="name" tick={AXIS_TICK} axisLine={false} tickLine={false} interval={0} tickMargin={8} />
          <YAxis allowDecimals={false} tick={AXIS_TICK} axisLine={false} tickLine={false} width={40} />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            labelStyle={TOOLTIP_LABEL_STYLE}
            itemStyle={TOOLTIP_ITEM_STYLE}
            formatter={(value) => [`${value}${unit ? ` ${unit}` : ""}`, "Count"]}
            cursor={{ fill: CURSOR_FILL }}
          />
          <Bar dataKey="value" fill={`url(#${gradientId})`} radius={[6, 6, 2, 2]} maxBarSize={44} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function StackedOutcomeChart({ data }: { data: { name: string; success: number; failed: number }[] }) {
  return (
    <div className="w-full">
      <div className="h-52 w-full" role="img" aria-label="Agent run outcomes by success and failure">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, left: -6, bottom: 0 }}>
            <defs>
              <linearGradient id="outcomeSuccess" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={COLORS.accent} />
                <stop offset="100%" stopColor={COLORS.primary} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 4" stroke={COLORS.grid} vertical={false} />
            <XAxis dataKey="name" tick={AXIS_TICK} axisLine={false} tickLine={false} interval={0} tickMargin={8} />
            <YAxis allowDecimals={false} tick={AXIS_TICK} axisLine={false} tickLine={false} width={40} />
            <Tooltip
              contentStyle={TOOLTIP_STYLE}
              labelStyle={TOOLTIP_LABEL_STYLE}
              itemStyle={TOOLTIP_ITEM_STYLE}
              cursor={{ fill: CURSOR_FILL }}
            />
            <Bar dataKey="success" name="Succeeded" stackId="a" fill="url(#outcomeSuccess)" radius={[0, 0, 0, 0]} maxBarSize={38} isAnimationActive={false} />
            <Bar dataKey="failed" name="Failed" stackId="a" fill={COLORS.danger} radius={[6, 6, 0, 0]} maxBarSize={38} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-2 flex items-center justify-center gap-4 text-[11px] text-muted" aria-hidden="true">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-sm bg-brand" />
          Succeeded
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-sm bg-danger" />
          Failed
        </span>
      </div>
    </div>
  );
}

export function DonutChart({
  data,
  ariaLabel,
  centerLabel,
  centerValue,
}: {
  data: { name: string; value: number }[];
  ariaLabel: string;
  centerLabel?: string;
  centerValue?: string;
}) {
  const total = data.reduce((sum, d) => sum + d.value, 0);
  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center">
      <div className="relative h-44 w-44 shrink-0" role="img" aria-label={ariaLabel}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius={54}
              outerRadius={76}
              paddingAngle={2}
              stroke="none"
              cornerRadius={4}
              isAnimationActive={false}
            >
              {data.map((entry, index) => (
                <Cell key={entry.name} fill={seriesColor(entry.name, index)} />
              ))}
            </Pie>
            <Tooltip contentStyle={TOOLTIP_STYLE} labelStyle={TOOLTIP_LABEL_STYLE} itemStyle={TOOLTIP_ITEM_STYLE} />
          </PieChart>
        </ResponsiveContainer>
        {centerValue ? (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-mono text-xl font-semibold text-ink">{centerValue}</span>
            {centerLabel ? <span className="text-[10px] uppercase tracking-wide text-faint">{centerLabel}</span> : null}
          </div>
        ) : null}
      </div>
      <ul className="w-full space-y-2">
        {data.map((entry, index) => (
          <li key={entry.name} className="flex items-center justify-between gap-3 text-sm">
            <span className="flex min-w-0 items-center gap-2 truncate text-muted">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-sm"
                style={{ backgroundColor: seriesColor(entry.name, index) }}
                aria-hidden="true"
              />
              <span className="truncate">{entry.name}</span>
            </span>
            <span className="shrink-0 font-mono text-xs font-semibold text-ink">
              {entry.value}
              {total > 0 ? <span className="ml-1 font-sans font-normal text-faint">({Math.round((entry.value / total) * 100)}%)</span> : null}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function ProgressBars({
  items,
  className,
}: {
  items: { name: string; value: number; sub?: string; tone?: "brand" | "warn" | "danger" | "navy" }[];
  className?: string;
}) {
  const toneBg: Record<string, string> = {
    brand: "bg-gradient-to-r from-brand to-accent",
    warn: "bg-warn",
    danger: "bg-danger",
    navy: "bg-accent",
  };
  return (
    <ul className={cn("space-y-4", className)}>
      {items.map((item) => (
        <li key={item.name}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="truncate font-medium text-ink">{item.name}</span>
            <span className="shrink-0 font-mono text-xs text-muted">{item.value}%</span>
          </div>
          <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-surface-2 ring-1 ring-inset ring-line">
            <div
              className={cn("h-full rounded-full", toneBg[item.tone ?? "brand"])}
              style={{ width: `${Math.max(0, Math.min(100, item.value))}%` }}
            />
          </div>
          {item.sub ? <p className="mt-1 text-xs text-faint">{item.sub}</p> : null}
        </li>
      ))}
    </ul>
  );
}
