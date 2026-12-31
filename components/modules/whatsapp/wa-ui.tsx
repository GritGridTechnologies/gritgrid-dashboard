import type { ButtonHTMLAttributes, ReactNode } from "react";
import { AlertTriangle, Check, CheckCheck, Clock } from "lucide-react";
import type { WaMessageStatus } from "@/lib/domain/types";
import { cn } from "@/lib/utils";
import { messageStatusLabel } from "./wa-utils";

export function WaIconButton({
  label,
  children,
  className,
  pressed,
  expanded,
  haspopup,
  ...props
}: Omit<ButtonHTMLAttributes<HTMLButtonElement>, "aria-label"> & {
  label: string;
  children: ReactNode;
  pressed?: boolean;
  expanded?: boolean;
  haspopup?: "menu" | "dialog" | "listbox";
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={props.title ?? label}
      aria-pressed={pressed}
      aria-expanded={expanded}
      aria-haspopup={haspopup}
      className={cn(
        "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-wa-secondary transition-colors hover:bg-wa-elevated hover:text-wa-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lavender focus-visible:ring-offset-2 focus-visible:ring-offset-wa-panel disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-wa-secondary",
        pressed && "bg-wa-accent/15 text-wa-accent-strong",
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}

/**
 * Delivery state is rendered only from the status reported by the data source.
 * Outbound bubbles and conversation rows use the same mapping.
 */
export function DeliveryTicks({
  status,
  onOutgoing = false,
  showLabel = false,
}: {
  status: WaMessageStatus;
  onOutgoing?: boolean;
  showLabel?: boolean;
}) {
  const label = messageStatusLabel(status);
  const iconClass = cn(
    "h-3.5 w-3.5 shrink-0",
    status === "failed" && "text-danger",
    status === "read" && (onOutgoing ? "text-wa-accent-strong" : "text-wa-accent"),
    status === "delivered" && (onOutgoing ? "text-wa-text/85" : "text-wa-secondary"),
    status === "sent" && (onOutgoing ? "text-wa-text/70" : "text-wa-muted"),
    status === "queued" && (onOutgoing ? "text-wa-text/65" : "text-wa-muted"),
  );

  let icon: ReactNode;
  if (status === "failed") icon = <AlertTriangle className={iconClass} aria-hidden="true" />;
  else if (status === "delivered" || status === "read") icon = <CheckCheck className={iconClass} aria-hidden="true" />;
  else if (status === "sent") icon = <Check className={iconClass} aria-hidden="true" />;
  else icon = <Clock className={iconClass} aria-hidden="true" />;

  return (
    <span className="inline-flex items-center gap-1" title={label}>
      {icon}
      <span className={showLabel ? "text-[10px] font-medium" : "sr-only"}>{label}</span>
    </span>
  );
}
