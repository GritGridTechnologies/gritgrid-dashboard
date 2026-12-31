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
  brand: "#0e6e63",
  navy: "#1d3654",
  warn: "#a3560a",
  danger: "#b42318",
  muted: "#94a3b8",
};

const TOOLTIP_STYLE = {
  borderRadius: 10,
  border: "1px solid #e2e8ef",
  boxShadow: "0 8px 24px rgba(15,27,45,0.12)",
  fontSize: 12,
  color: "#0f1b2d",
  padding: "8px 10px",
};

const AXIS_TICK = { fontSize: 11, fill: "#7c8da1" };

function shortDate(value: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return `${value.slice(8, 10)}/${value.slice(5, 7)}`;
  return value;
}

export function AttendanceTrendChart({ data }: { data: { date: string; presentPct: number }[] }) {
  return (
    <div className="h-56 w-full" role="img" aria-label="Attendance rate trend across recent working days">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <defs>
            <linearGradient id="attendanceFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={COLORS.brand} stopOpacity={0.28} />
              <stop offset="100%" stopColor={COLORS.brand} stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#e8edf3" vertical={false} />
          <XAxis dataKey="date" tickFormatter={shortDate} tick={AXIS_TICK} axisLine={false} tickLine={false} />
          <YAxis domain={[0, 100]} tickFormatter={(v: number) => `${v}%`} tick={AXIS_TICK} axisLine={false} tickLine={false} width={46} />
          <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(value) => [`${value}%`, "Attendance"]} labelFormatter={(label) => shortDate(String(label))} />
          <Area type="monotone" dataKey="presentPct" stroke={COLORS.brand} strokeWidth={2} fill="url(#attendanceFill)" isAnimationActive={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function SimpleBarChart({
  data,
  color = COLORS.brand,
  unit,
  ariaLabel,
}: {
  data: { name: string; value: number }[];
  color?: string;
  unit?: string;
  ariaLabel: string;
}) {
  return (
    <div className="h-56 w-full" role="img" aria-label={ariaLabel}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e8edf3" vertical={false} />
          <XAxis dataKey="name" tick={AXIS_TICK} axisLine={false} tickLine={false} interval={0} />
          <YAxis allowDecimals={false} tick={AXIS_TICK} axisLine={false} tickLine={false} width={40} />
          <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(value) => [`${value}${unit ? ` ${unit}` : ""}`, "Count"]} cursor={{ fill: "rgba(14,110,99,0.06)" }} />
          <Bar dataKey="value" fill={color} radius={[6, 6, 0, 0]} maxBarSize={44} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function StackedOutcomeChart({ data }: { data: { name: string; success: number; failed: number }[] }) {
  return (
    <div className="h-56 w-full" role="img" aria-label="Agent run outcomes by success and failure">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e8edf3" vertical={false} />
          <XAxis dataKey="name" tick={AXIS_TICK} axisLine={false} tickLine={false} interval={0} />
          <YAxis allowDecimals={false} tick={AXIS_TICK} axisLine={false} tickLine={false} width={40} />
          <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: "rgba(14,110,99,0.06)" }} />
          <Bar dataKey="success" name="Succeeded" stackId="a" fill={COLORS.brand} radius={[0, 0, 0, 0]} maxBarSize={38} isAnimationActive={false} />
          <Bar dataKey="failed" name="Failed" stackId="a" fill={COLORS.danger} radius={[6, 6, 0, 0]} maxBarSize={38} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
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
  const palette = [COLORS.brand, COLORS.navy, COLORS.warn, COLORS.danger, COLORS.muted];
  const total = data.reduce((sum, d) => sum + d.value, 0);
  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center">
      <div className="relative h-44 w-44 shrink-0" role="img" aria-label={ariaLabel}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="name" innerRadius={54} outerRadius={76} paddingAngle={2} stroke="none" isAnimationActive={false}>
              {data.map((entry, index) => (
                <Cell key={entry.name} fill={palette[index % palette.length]} />
              ))}
            </Pie>
            <Tooltip contentStyle={TOOLTIP_STYLE} />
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
            <span className="flex items-center gap-2 text-muted">
              <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: palette[index % palette.length] }} aria-hidden="true" />
              {entry.name}
            </span>
            <span className="font-mono text-xs font-semibold text-ink">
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
    brand: "bg-brand",
    warn: "bg-warn",
    danger: "bg-danger",
    navy: "bg-navy-3",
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
