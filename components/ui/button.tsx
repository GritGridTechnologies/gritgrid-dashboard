import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "navy";
type Size = "sm" | "md" | "icon";

const VARIANTS: Record<Variant, string> = {
  primary:
    "bg-gradient-to-b from-brand to-[#7f5ce6] text-on-brand border-white/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_12px_26px_-14px_rgba(155,123,247,0.9)] hover:from-brand-hover hover:to-brand hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.26),0_14px_30px_-12px_rgba(155,123,247,0.85)]",
  secondary:
    "bg-white/[0.035] text-lavender border-white/10 hover:border-brand/40 hover:bg-white/[0.07] hover:text-lavender",
  ghost: "bg-transparent text-muted border-transparent hover:bg-white/[0.05] hover:text-ink",
  danger: "bg-danger/10 text-danger border-danger/30 hover:border-danger/55 hover:bg-danger/15",
  navy: "bg-brand-soft text-lavender border-brand/30 hover:bg-brand/20",
};

const SIZES: Record<Size, string> = {
  sm: "h-7.5 px-2.5 text-xs gap-1.5",
  md: "h-9 px-3.5 text-[13px] gap-2",
  icon: "h-9 w-9 p-0",
};

export function buttonClasses(variant: Variant = "secondary", size: Size = "md", className?: string) {
  return cn(
    "inline-flex shrink-0 items-center justify-center rounded-lg border font-semibold transition-[background-color,border-color,color,box-shadow,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lavender focus-visible:ring-offset-2 focus-visible:ring-offset-canvas active:translate-y-px disabled:cursor-not-allowed disabled:opacity-45 disabled:active:translate-y-0",
    VARIANTS[variant],
    SIZES[size],
    className,
  );
}

export function Button({
  variant = "secondary",
  size = "md",
  className,
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size }) {
  return <button type={type} className={buttonClasses(variant, size, className)} {...props} />;
}
