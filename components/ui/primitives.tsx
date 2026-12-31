"use client";

import { useId, type ReactNode } from "react";
import { FlaskConical, Lock, Radio } from "lucide-react";
import { cn, initials } from "@/lib/utils";
import type { Tone } from "@/lib/ui/tones";
import { buttonClass, type ButtonVariant } from "@/lib/ui/button";

/* ---------------------------------- Button --------------------------------- */

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: "sm" | "md";
  /** When set the button is disabled and the reason is shown + announced. */
  lockReason?: string;
  /** Where the lock reason is rendered. Use "sr-only" in dense toolbars. */
  lockCaption?: "visible" | "sr-only";
  icon?: ReactNode;
}

export function Button({
  variant = "secondary",
  size = "md",
  lockReason,
  lockCaption = "visible",
  icon,
  children,
  className,
  disabled,
  ...rest
}: ButtonProps) {
  const reasonId = useId();
  const blocked = Boolean(lockReason) || Boolean(disabled);
  const button = (
    <button
      type="button"
      {...rest}
      disabled={blocked}
      aria-describedby={lockReason ? reasonId : rest["aria-describedby"]}
      title={lockReason ?? rest.title}
      className={cn(buttonClass(variant, size), className)}
    >
      {lockReason ? <Lock aria-hidden="true" className="h-3.5 w-3.5 shrink-0" /> : icon}
      {children}
    </button>
  );
  if (!lockReason) return button;
  return (
    <span className="inline-flex max-w-full flex-col items-start gap-1">
      {button}
      <span id={reasonId} className={lockCaption === "sr-only" ? "sr-only" : "text-[11px] leading-snug text-faint"}>
        {lockReason}
      </span>
    </span>
  );
}

interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
}

export function IconButton({ label, children, className, ...rest }: IconButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      {...rest}
      className={cn(
        "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-transparent text-muted transition-colors hover:bg-surface-2 hover:text-foreground disabled:opacity-45",
        className,
      )}
    >
      {children}
    </button>
  );
}

/* ---------------------------------- Badge ---------------------------------- */

const badgeTones: Record<Tone, string> = {
  neutral: "border-border-strong bg-surface-2 text-muted",
  primary: "border-primary/30 bg-primary/10 text-primary",
  accent: "border-accent/30 bg-accent/10 text-accent",
  success: "border-success/30 bg-success/10 text-success",
  warning: "border-warning/30 bg-warning/10 text-warning",
  danger: "border-danger/35 bg-danger/10 text-danger",
  info: "border-info/30 bg-info/10 text-info",
};

export function Badge({
  tone = "neutral",
  children,
  className,
  dot = false,
}: {
  tone?: Tone;
  children: ReactNode;
  className?: string;
  dot?: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border px-2 py-0.5 text-[11px] font-medium leading-5",
        badgeTones[tone],
        className,
      )}
    >
      {dot ? <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-current" /> : null}
      {children}
    </span>
  );
}

export function PreviewBadge({ className }: { className?: string }) {
  return (
    <Badge tone="warning" className={className}>
      <FlaskConical aria-hidden="true" className="h-3 w-3" />
      Preview data
    </Badge>
  );
}

export function LiveBadge({ className }: { className?: string }) {
  return (
    <Badge tone="success" className={className}>
      <Radio aria-hidden="true" className="h-3 w-3" />
      Live check
    </Badge>
  );
}

/* ---------------------------------- Card ----------------------------------- */

export function Card({
  children,
  className,
  as: Component = "section",
}: {
  children: ReactNode;
  className?: string;
  as?: "section" | "div" | "article" | "aside";
}) {
  return <Component className={cn("panel", className)}>{children}</Component>;
}

export function CardHeader({
  title,
  description,
  action,
  className,
}: {
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap items-start justify-between gap-3 px-4 pt-4 sm:px-5", className)}>
      <div className="min-w-0">
        <h2 className="text-sm font-semibold text-foreground">{title}</h2>
        {description ? <p className="mt-1 text-xs leading-relaxed text-muted">{description}</p> : null}
      </div>
      {action ? <div className="flex shrink-0 items-center gap-2">{action}</div> : null}
    </div>
  );
}

/* -------------------------------- PageHeader ------------------------------- */

export function PageHeader({
  eyebrow,
  title,
  description,
  meta,
  actions,
}: {
  eyebrow: string;
  title: string;
  description: string;
  meta?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="rise grid-motif relative overflow-hidden rounded-xl border border-border bg-surface px-5 py-5 sm:px-6 sm:py-6">
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-surface via-surface/90 to-surface/40" aria-hidden="true" />
      <div className="relative flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0 max-w-3xl">
          <p className="eyebrow text-primary">{eyebrow}</p>
          <h1 className="mt-2 text-balance text-2xl font-semibold tracking-tight text-foreground sm:text-[28px] sm:leading-tight">
            {title}
          </h1>
          <p className="mt-2 text-pretty text-sm leading-relaxed text-muted">{description}</p>
          {meta ? <div className="mt-3 flex flex-wrap items-center gap-2">{meta}</div> : null}
        </div>
        {actions ? <div className="flex flex-wrap items-start gap-3">{actions}</div> : null}
      </div>
    </header>
  );
}

/* --------------------------------- StatCard -------------------------------- */

export function StatCard({
  label,
  value,
  hint,
  tone = "neutral",
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: Tone;
}) {
  const accent: Record<Tone, string> = {
    neutral: "bg-border-strong",
    primary: "bg-primary",
    accent: "bg-accent",
    success: "bg-success",
    warning: "bg-warning",
    danger: "bg-danger",
    info: "bg-info",
  };
  return (
    <div className="panel relative overflow-hidden p-4">
      <span aria-hidden="true" className={cn("absolute inset-y-0 left-0 w-[3px]", accent[tone])} />
      <p className="eyebrow">{label}</p>
      <p className="mt-2 font-mono text-2xl font-medium leading-none text-foreground">{value}</p>
      {hint ? <p className="mt-2 text-xs leading-snug text-muted">{hint}</p> : null}
    </div>
  );
}

/* --------------------------------- Progress -------------------------------- */

export function Progress({
  value,
  label,
  tone = "primary",
}: {
  value: number;
  label: string;
  tone?: "primary" | "success" | "warning" | "danger" | "accent";
}) {
  const clamped = Math.max(0, Math.min(100, value));
  const fill: Record<string, string> = {
    primary: "bg-primary",
    success: "bg-success",
    warning: "bg-warning",
    danger: "bg-danger",
    accent: "bg-accent",
  };
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={clamped}
      className="h-1.5 w-full overflow-hidden rounded-full bg-surface-3"
    >
      <div className={cn("h-full rounded-full", fill[tone])} style={{ width: `${clamped}%` }} />
    </div>
  );
}

/* ---------------------------------- Avatar --------------------------------- */

export function Avatar({ name, size = "md" }: { name: string; size?: "sm" | "md" }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full border border-border-strong bg-surface-3 font-mono font-medium text-muted",
        size === "sm" ? "h-7 w-7 text-[10px]" : "h-9 w-9 text-xs",
      )}
    >
      {initials(name) || "–"}
    </span>
  );
}

/* -------------------------------- KeyValue --------------------------------- */

export function DetailList({ items }: { items: { label: string; value: ReactNode }[] }) {
  return (
    <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
      {items.map((item) => (
        <div key={item.label} className="min-w-0">
          <dt className="eyebrow">{item.label}</dt>
          <dd className="mt-1 break-words text-sm text-foreground">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/* --------------------------------- Callout --------------------------------- */

export function Callout({
  tone = "neutral",
  title,
  children,
  icon,
}: {
  tone?: Tone;
  title?: string;
  children: ReactNode;
  icon?: ReactNode;
}) {
  const border: Record<Tone, string> = {
    neutral: "border-border-strong bg-surface-2",
    primary: "border-primary/30 bg-primary/5",
    accent: "border-accent/30 bg-accent/5",
    success: "border-success/30 bg-success/5",
    warning: "border-warning/30 bg-warning/5",
    danger: "border-danger/35 bg-danger/5",
    info: "border-info/30 bg-info/5",
  };
  const text: Record<Tone, string> = {
    neutral: "text-muted",
    primary: "text-primary",
    accent: "text-accent",
    success: "text-success",
    warning: "text-warning",
    danger: "text-danger",
    info: "text-info",
  };
  return (
    <div className={cn("rounded-lg border px-3.5 py-3 text-xs leading-relaxed", border[tone])}>
      <div className="flex gap-2.5">
        {icon ? <span className={cn("mt-0.5 shrink-0", text[tone])}>{icon}</span> : null}
        <div className="min-w-0">
          {title ? <p className={cn("font-semibold", text[tone])}>{title}</p> : null}
          <div className={cn(title ? "mt-1 text-muted" : "", text[tone] === "text-muted" ? "" : "text-muted")}>{children}</div>
        </div>
      </div>
    </div>
  );
}

/* --------------------------------- Section --------------------------------- */

export function SectionLabel({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn("eyebrow", className)}>{children}</p>;
}

export function PreviewFootnote({ children }: { children?: ReactNode }) {
  return (
    <p className="flex flex-wrap items-center gap-1.5 border-t border-border px-4 py-3 text-[11px] leading-relaxed text-faint sm:px-5">
      <FlaskConical aria-hidden="true" className="h-3 w-3 shrink-0 text-warning" />
      {children ?? "Preview data — sample records for layout only. Nothing here is live company data."}
    </p>
  );
}
