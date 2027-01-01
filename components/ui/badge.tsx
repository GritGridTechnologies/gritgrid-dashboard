import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type BadgeTone =
  | "neutral"
  | "brand"
  | "success"
  | "warn"
  | "danger"
  | "navy"
  | "info"
  | "progress"
  | "purple"
  | "teal"
  | "outline";

const TONES: Record<BadgeTone, string> = {
  neutral: "bg-surface-2/80 text-muted border-line",
  brand: "bg-success/10 text-success border-success/25",
  success: "bg-success/10 text-success border-success/25",
  warn: "bg-warn/10 text-warn border-warn/25",
  danger: "bg-danger/10 text-danger border-danger/25",
  navy: "bg-progress/10 text-lavender-blue border-progress/25",
  info: "bg-info/10 text-info border-info/25",
  progress: "bg-progress/10 text-lavender-blue border-progress/25",
  purple: "bg-brand/12 text-lavender border-brand/30",
  teal: "bg-teal/10 text-teal border-teal/25",
  outline: "bg-transparent text-muted border-line-strong",
};

export function Badge({
  tone = "neutral",
  className,
  children,
}: {
  tone?: BadgeTone;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border px-2 py-0.5 text-[10.5px] font-semibold leading-5 tracking-wide",
        TONES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

const DOT_TONES: Record<BadgeTone, string> = {
  neutral: "bg-faint",
  brand: "bg-success",
  success: "bg-success",
  warn: "bg-warn",
  danger: "bg-danger",
  navy: "bg-lavender-blue",
  info: "bg-info",
  progress: "bg-lavender-blue",
  purple: "bg-brand",
  teal: "bg-teal",
  outline: "bg-line-strong",
};

export function StatusDot({ tone = "neutral", pulse = false }: { tone?: BadgeTone; pulse?: boolean }) {
  return (
    <span className="relative inline-flex h-2 w-2 shrink-0" aria-hidden="true">
      {pulse ? <span className={cn("absolute inline-flex h-full w-full animate-ping rounded-full opacity-60", DOT_TONES[tone])} /> : null}
      <span className={cn("relative inline-flex h-2 w-2 rounded-full", DOT_TONES[tone])} />
    </span>
  );
}
