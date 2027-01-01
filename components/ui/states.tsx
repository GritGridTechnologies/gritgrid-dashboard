import type { ReactNode } from "react";
import Link from "next/link";
import { AlertTriangle, Inbox, Lock, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";
import { buttonClasses } from "@/components/ui/button";

export function EmptyState({
  title,
  description,
  action,
  icon,
  className,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  icon?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("glass-panel flex flex-col items-center justify-center rounded-2xl border border-dashed border-line-strong/80 px-6 py-12 text-center", className)}>
      <div className="flex h-11 w-11 items-center justify-center rounded-full border border-line bg-elevated text-accent">
        {icon ?? <Inbox className="h-5 w-5" aria-hidden="true" />}
      </div>
      <h3 className="mt-4 text-sm font-semibold text-ink">{title}</h3>
      {description ? <p className="mt-1.5 max-w-md text-sm leading-relaxed text-muted">{description}</p> : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

export function ErrorState({
  title = "Something went wrong",
  description = "This section could not be loaded. Try again or check the backend connection.",
  onRetryHref,
  className,
}: {
  title?: string;
  description?: string;
  onRetryHref?: string;
  className?: string;
}) {
  return (
    <div role="alert" className={cn("flex flex-col items-center justify-center rounded-xl border border-danger/30 bg-danger-soft/50 px-6 py-10 text-center", className)}>
      <AlertTriangle className="h-5 w-5 text-danger" aria-hidden="true" />
      <h3 className="mt-3 text-sm font-semibold text-ink">{title}</h3>
      <p className="mt-1 max-w-md text-sm leading-relaxed text-muted">{description}</p>
      {onRetryHref ? (
        <Link href={onRetryHref} className={buttonClasses("secondary", "sm", "mt-4")}>
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Retry
        </Link>
      ) : null}
    </div>
  );
}

export function PermissionDenied({
  title = "You don't have access to this action",
  description = "Your current role does not include this capability. Ask a workspace administrator to review your access.",
  className,
}: {
  title?: string;
  description?: string;
  className?: string;
}) {
  return (
    <div role="alert" className={cn("flex flex-col items-start gap-2 rounded-xl border border-warn/30 bg-warn-soft/50 px-5 py-4", className)}>
      <div className="flex items-center gap-2 text-sm font-semibold text-ink">
        <Lock className="h-4 w-4 text-warn" aria-hidden="true" />
        {title}
      </div>
      <p className="text-sm leading-relaxed text-muted">{description}</p>
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-md bg-elevated/80", className)} aria-hidden="true" />;
}

export function PageSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading page">
      <div className="space-y-2">
        <Skeleton className="h-7 w-56" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>
      <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-30 rounded-2xl" />
        ))}
      </div>
      <div className="grid gap-3.5 lg:grid-cols-2">
        <Skeleton className="h-72 rounded-2xl" />
        <Skeleton className="h-72 rounded-2xl" />
      </div>
    </div>
  );
}

export function TableSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className="glass-panel space-y-2 rounded-2xl border border-line/70 p-4" aria-busy="true" aria-label="Loading table">
      <Skeleton className="h-8 w-full" />
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} className="h-10 w-full" />
      ))}
    </div>
  );
}
