import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type BadgeTone = "neutral" | "brand" | "warn" | "danger" | "navy" | "outline";

const TONES: Record<BadgeTone, string> = {
  neutral: "bg-surface-2 text-muted border-line",
  brand: "bg-brand-soft text-brand-strong border-transparent",
  warn: "bg-warn-soft text-warn border-transparent",
  danger: "bg-danger-soft text-danger border-transparent",
  navy: "bg-navy text-on-navy border-transparent",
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
        "inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-semibold leading-5 tracking-wide",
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
  brand: "bg-brand",
  warn: "bg-warn",
  danger: "bg-danger",
  navy: "bg-navy-3",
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
