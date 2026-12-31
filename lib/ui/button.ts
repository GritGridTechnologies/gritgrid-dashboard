import { cn } from "@/lib/utils";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "quiet";

export function buttonClass(variant: ButtonVariant = "secondary", size: "sm" | "md" = "md"): string {
  const base =
    "inline-flex items-center justify-center gap-1.5 rounded-lg font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-45";
  const sizes = size === "sm" ? "h-8 px-2.5 text-xs" : "h-9 px-3.5 text-sm";
  const variants: Record<ButtonVariant, string> = {
    primary: "border border-primary bg-primary text-primary-foreground hover:bg-primary/90",
    secondary: "border border-border-strong bg-surface-2 text-foreground hover:bg-surface-3",
    ghost: "border border-transparent text-muted hover:bg-surface-2 hover:text-foreground",
    danger: "border border-danger bg-danger text-background hover:bg-danger/90",
    quiet: "border border-transparent text-primary hover:bg-primary/10",
  };
  return cn(base, sizes, variants[variant]);
}
