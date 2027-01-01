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
  purple: "#9B7BF7",
  lavender: "#C9B8FF",
  lavenderBlue: "#96A6FF",
  teal: "#52C7C2",
  emerald: "#48D597",
  gold: "#F1C06C",
  coral: "#F98D7C",
  muted: "#6F6585",
  grid: "#292140",
  axis: "#948AA8",
  tooltipBg: "#181223",
  tooltipBorder: "#3A3052",
  ink: "#F5F1FB",
};

const SERIES_FALLBACK = [
  COLORS.teal,
  COLORS.lavenderBlue,
  COLORS.gold,
  COLORS.emerald,
  COLORS.coral,
  COLORS.purple,
];

const NAME_COLORS: Record<string, string> = {
  backlog: COLORS.muted,
  todo: COLORS.teal,
  "in progress": COLORS.lavenderBlue,
  review: COLORS.gold,
  done: COLORS.emerald,
  queued: COLORS.muted,
  sent: COLORS.lavender,
  delivered: COLORS.teal,
  read: COLORS.lavenderBlue,
  failed: COLORS.coral,
  present: COLORS.emerald,
  late: COLORS.gold,
  remote: COLORS.teal,
  "on leave": COLORS.lavenderBlue,
  absent: COLORS.coral,
};

function seriesColor(name: string, index: number): string {
  return NAME_COLORS[name.trim().toLowerCase()] ?? SERIES_FALLBACK[index % SERIES_FALLBACK.length];
}

const TOOLTIP_STYLE = {
  borderRadius: 12,
  border: `1px solid ${COLORS.tooltipBorder}`,
  backgroundColor: COLORS.tooltipBg,
  boxShadow: "0 24px 50px -20px rgba(2,1,6,0.9)",
  fontSize: 12,
  color: COLORS.ink,
  padding: "8px 11px",
};
const TOOLTIP_LABEL_STYLE = { color: COLORS.lavender, fontWeight: 600, marginBottom: 2 };
const TOOLTIP_ITEM_STYLE = { color: COLORS.ink };
const AXIS_TICK = { fontSize: 10.5, fill: COLORS.axis };
const CURSOR_FILL = "rgba(150,166,255,0.08)";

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
              <stop offset="0%" stopColor={COLORS.teal} stopOpacity={0.38} />
              <stop offset="55%" stopColor={COLORS.teal} stopOpacity={0.1} />
              <stop offset="100%" stopColor={COLORS.teal} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="2 5" stroke={COLORS.grid} vertical={false} />
          <XAxis dataKey="date" tickFormatter={shortDate} tick={AXIS_TICK} axisLine={false} tickLine={false} tickMargin={8} />
          <YAxis domain={[0, 100]} tickFormatter={(v: number) => `${v}%`} tick={AXIS_TICK} axisLine={false} tickLine={false} width={46} />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            labelStyle={TOOLTIP_LABEL_STYLE}
            itemStyle={TOOLTIP_ITEM_STYLE}
            formatter={(value) => [`${value}%`, "Attendance"]}
            labelFormatter={(label) => shortDate(String(label))}
            cursor={{ stroke: COLORS.lavenderBlue, strokeOpacity: 0.35, strokeDasharray: "4 4" }}
          />
          <Area
            type="monotone"
            dataKey="presentPct"
            stroke={COLORS.teal}
            strokeWidth={2.25}
            fill="url(#attendanceFill)"
            activeDot={{ r: 4, fill: COLORS.ink, stroke: COLORS.teal, strokeWidth: 2 }}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function SimpleBarChart({
  data,
  color = COLORS.teal,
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
              <stop offset="0%" stopColor={color} stopOpacity={1} />
              <stop offset="100%" stopColor={color} stopOpacity={0.45} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="2 5" stroke={COLORS.grid} vertical={false} />
          <XAxis dataKey="name" tick={AXIS_TICK} axisLine={false} tickLine={false} interval={0} tickMargin={8} />
          <YAxis allowDecimals={false} tick={AXIS_TICK} axisLine={false} tickLine={false} width={40} />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            labelStyle={TOOLTIP_LABEL_STYLE}
            itemStyle={TOOLTIP_ITEM_STYLE}
            formatter={(value) => [`${value}${unit ? ` ${unit}` : ""}`, "Count"]}
            cursor={{ fill: CURSOR_FILL }}
          />
          <Bar dataKey="value" fill={`url(#${gradientId})`} radius={[7, 7, 3, 3]} maxBarSize={42} isAnimationActive={false} />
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
                <stop offset="0%" stopColor={COLORS.emerald} />
                <stop offset="100%" stopColor={COLORS.teal} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="2 5" stroke={COLORS.grid} vertical={false} />
            <XAxis dataKey="name" tick={AXIS_TICK} axisLine={false} tickLine={false} interval={0} tickMargin={8} />
            <YAxis allowDecimals={false} tick={AXIS_TICK} axisLine={false} tickLine={false} width={40} />
            <Tooltip
              contentStyle={TOOLTIP_STYLE}
              labelStyle={TOOLTIP_LABEL_STYLE}
              itemStyle={TOOLTIP_ITEM_STYLE}
              cursor={{ fill: CURSOR_FILL }}
            />
            <Bar dataKey="success" name="Succeeded" stackId="a" fill="url(#outcomeSuccess)" radius={[0, 0, 0, 0]} maxBarSize={36} isAnimationActive={false} />
            <Bar dataKey="failed" name="Failed" stackId="a" fill={COLORS.coral} radius={[6, 6, 0, 0]} maxBarSize={36} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-2 flex items-center justify-center gap-4 text-[11px] text-muted" aria-hidden="true">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-sm bg-emerald" />
          Succeeded
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-sm bg-coral" />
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
              innerRadius={56}
              outerRadius={78}
              paddingAngle={2.5}
              stroke="none"
              cornerRadius={5}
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
            {centerLabel ? <span className="text-[10px] uppercase tracking-[0.12em] text-faint">{centerLabel}</span> : null}
          </div>
        ) : null}
      </div>
      <ul className="w-full space-y-2">
        {data.map((entry, index) => (
          <li key={entry.name} className="flex items-center justify-between gap-3 text-[13px]">
            <span className="flex min-w-0 items-center gap-2 truncate text-muted">
              <span
                className="h-2 w-2 shrink-0 rounded-[3px]"
                style={{ backgroundColor: seriesColor(entry.name, index) }}
                aria-hidden="true"
              />
              <span className="truncate">{entry.name}</span>
            </span>
            <span className="shrink-0 font-mono text-[11.5px] font-semibold text-ink">
              {entry.value}
              {total > 0 ? <span className="ml-1 font-sans font-normal text-faint">({Math.round((entry.value / total) * 100)}%)</span> : null}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const PROGRESS_TONES: Record<string, string> = {
  brand: "bg-gradient-to-r from-[#7f5ce6] to-[#96a6ff]",
  teal: "bg-gradient-to-r from-[#3aa7ad] to-teal",
  emerald: "bg-gradient-to-r from-teal to-emerald",
  gold: "bg-gradient-to-r from-[#d59a45] to-gold",
  warn: "bg-gradient-to-r from-[#d59a45] to-gold",
  danger: "bg-gradient-to-r from-[#dd6157] to-coral",
  coral: "bg-gradient-to-r from-[#dd6157] to-coral",
  navy: "bg-gradient-to-r from-lavender-blue to-lavender",
  lavender: "bg-gradient-to-r from-lavender-blue to-lavender",
};

export function ProgressBars({
  items,
  className,
}: {
  items: { name: string; value: number; sub?: string; tone?: "brand" | "warn" | "danger" | "navy" | "teal" | "emerald" | "gold" | "coral" | "lavender" }[];
  className?: string;
}) {
  return (
    <ul className={cn("space-y-3.5", className)}>
      {items.map((item) => (
        <li key={item.name}>
          <div className="flex items-baseline justify-between gap-3 text-[13px]">
            <span className="truncate font-medium text-ink">{item.name}</span>
            <span className="shrink-0 font-mono text-[11.5px] text-muted">{item.value}%</span>
          </div>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
            <div
              className={cn("h-full rounded-full", PROGRESS_TONES[item.tone ?? "brand"] ?? PROGRESS_TONES.brand)}
              style={{ width: `${Math.max(0, Math.min(100, item.value))}%` }}
            />
          </div>
          {item.sub ? <p className="mt-1 text-[11px] text-faint">{item.sub}</p> : null}
        </li>
      ))}
    </ul>
  );
}
