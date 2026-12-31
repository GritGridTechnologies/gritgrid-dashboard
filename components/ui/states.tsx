"use client";

import type { ReactNode } from "react";
import { CircleAlert, Inbox, Lock, RefreshCw, SearchX } from "lucide-react";
import { Button } from "@/components/ui/primitives";

export type DataStatus = "ready" | "loading" | "error" | "forbidden" | "empty";

export function EmptyState({
  title,
  description,
  icon,
  action,
}: {
  title: string;
  description: string;
  icon?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-border-strong bg-surface-2/40 px-6 py-12 text-center">
      <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-border-strong bg-surface-2 text-faint">
        {icon ?? <SearchX aria-hidden="true" className="h-5 w-5" />}
      </span>
      <div className="max-w-sm">
        <p className="text-sm font-semibold text-foreground">{title}</p>
        <p className="mt-1 text-xs leading-relaxed text-muted">{description}</p>
      </div>
      {action}
    </div>
  );
}

export function ErrorState({
  title = "This view could not be loaded",
  description,
  onRetry,
}: {
  title?: string;
  description: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center gap-3 rounded-lg border border-danger/35 bg-danger/5 px-6 py-12 text-center"
    >
      <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-danger/35 bg-danger/10 text-danger">
        <CircleAlert aria-hidden="true" className="h-5 w-5" />
      </span>
      <div className="max-w-md">
        <p className="text-sm font-semibold text-foreground">{title}</p>
        <p className="mt-1 text-xs leading-relaxed text-muted">{description}</p>
      </div>
      {onRetry ? (
        <Button variant="secondary" size="sm" icon={<RefreshCw aria-hidden="true" className="h-3.5 w-3.5" />} onClick={onRetry}>
          Retry
        </Button>
      ) : null}
    </div>
  );
}

export function PermissionDenied({
  title = "You do not have permission to view this",
  description,
}: {
  title?: string;
  description: string;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center gap-3 rounded-lg border border-warning/30 bg-warning/5 px-6 py-12 text-center"
    >
      <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-warning/30 bg-warning/10 text-warning">
        <Lock aria-hidden="true" className="h-5 w-5" />
      </span>
      <div className="max-w-md">
        <p className="text-sm font-semibold text-foreground">{title}</p>
        <p className="mt-1 text-xs leading-relaxed text-muted">{description}</p>
      </div>
    </div>
  );
}

export function LoadingState({ label = "Loading preview records", compact = false }: { label?: string; compact?: boolean }) {
  return (
    <div role="status" aria-live="polite" className="space-y-3">
      <span className="sr-only">{label}</span>
      {!compact ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((index) => (
            <div key={index} className="h-24 animate-pulse rounded-xl border border-border bg-surface" />
          ))}
        </div>
      ) : null}
      <div className="space-y-2 rounded-xl border border-border bg-surface p-4">
        {[0, 1, 2, 3, 4].map((index) => (
          <div key={index} className="h-9 animate-pulse rounded-lg bg-surface-2" />
        ))}
      </div>
    </div>
  );
}

interface StateViewProps {
  status: DataStatus;
  children: ReactNode;
  onRetry?: () => void;
  errorTitle?: string;
  errorDescription?: string;
  forbiddenDescription?: string;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;
  loadingLabel?: string;
}

/**
 * Consistent state machine for every data-driven view:
 * forbidden → error → loading → empty → ready content.
 */
export function StateView({
  status,
  children,
  onRetry,
  errorTitle,
  errorDescription,
  forbiddenDescription,
  emptyTitle,
  emptyDescription,
  emptyAction,
  loadingLabel,
}: StateViewProps) {
  if (status === "forbidden") {
    return (
      <PermissionDenied
        description={
          forbiddenDescription ??
          "Your role does not grant access to this module. Ask a workspace owner or admin to review your permissions."
        }
      />
    );
  }
  if (status === "error") {
    return (
      <ErrorState
        title={errorTitle}
        description={errorDescription ?? "The data source failed to respond. Nothing was changed."}
        onRetry={onRetry}
      />
    );
  }
  if (status === "loading") {
    return <LoadingState label={loadingLabel} />;
  }
  if (status === "empty") {
    return (
      <EmptyState
        title={emptyTitle ?? "No records yet"}
        description={emptyDescription ?? "Records will appear here once data exists for this module."}
        icon={<Inbox aria-hidden="true" className="h-5 w-5" />}
        action={emptyAction}
      />
    );
  }
  return <>{children}</>;
}
