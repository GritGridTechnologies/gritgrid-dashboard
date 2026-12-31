import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "navy";
type Size = "sm" | "md" | "icon";

const VARIANTS: Record<Variant, string> = {
  primary:
    "bg-brand text-on-brand border-transparent shadow-[0_10px_24px_-12px_rgba(149,101,245,0.9)] hover:bg-brand-hover hover:shadow-[0_12px_28px_-10px_rgba(149,101,245,0.85)]",
  secondary: "bg-elevated text-lavender border-brand/25 hover:border-brand/50 hover:bg-navy-2 hover:text-lavender",
  ghost: "bg-transparent text-muted border-transparent hover:bg-elevated hover:text-ink",
  danger: "bg-danger-soft text-danger border-danger/35 hover:border-danger/60 hover:bg-danger/15",
  navy: "bg-brand-soft text-lavender border-brand/30 hover:bg-brand/20",
};

const SIZES: Record<Size, string> = {
  sm: "h-8 px-3 text-xs gap-1.5",
  md: "h-9.5 px-4 text-sm gap-2",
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
