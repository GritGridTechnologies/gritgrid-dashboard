import { Database, FlaskConical, Lock, PlugZap, Radio, ShieldAlert, TriangleAlert } from "lucide-react";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import type { DataSource, ProvenanceState } from "@/lib/services/types";
import { provenanceStateLabel } from "@/lib/services/provenance";

const STATE_TONE: Record<ProvenanceState, BadgeTone> = {
  live: "success",
  preview: "info",
  not_connected: "info",
  unauthenticated: "warn",
  forbidden: "warn",
  not_found: "neutral",
  error: "danger",
};

/**
 * Visible provenance label. Live is only shown for validated backend data
 * fetched for an authenticated, permitted reader. Every other state is
 * explicitly labelled with what the user is actually looking at.
 */
export function DataSourceBadge({
  source,
  state,
  reason,
  compact = false,
}: {
  source: DataSource;
  state?: ProvenanceState;
  reason?: string;
  compact?: boolean;
}) {
  const effective: ProvenanceState = state ?? (source === "live" ? "live" : "preview");

  if (effective === "live") {
    return (
      <span title={reason ?? "Loaded from the GritGrid backend in this request."}>
        <Badge tone="success">
          <Radio className="h-3 w-3" aria-hidden="true" />
          {compact ? "Live" : "Live backend"}
        </Badge>
      </span>
    );
  }

  const label = provenanceStateLabel(effective);
  const icon =
    effective === "error" || effective === "not_found" ? (
      <TriangleAlert className="h-3 w-3" aria-hidden="true" />
    ) : effective === "unauthenticated" || effective === "forbidden" ? (
      <Lock className="h-3 w-3" aria-hidden="true" />
    ) : effective === "not_connected" ? (
      <PlugZap className="h-3 w-3" aria-hidden="true" />
    ) : (
      <FlaskConical className="h-3 w-3" aria-hidden="true" />
    );

  const title =
    reason ??
    (effective === "not_connected"
      ? "Backend endpoint not available; showing clearly-labelled preview data."
      : effective === "error"
        ? "Backend request failed; showing clearly-labelled preview data."
        : effective === "forbidden"
          ? "Your role cannot view live data; showing sample preview data."
          : effective === "unauthenticated"
            ? "Sign in required for live data; showing sample preview data."
            : "Showing clearly-labelled preview data.");

  return (
    <span title={title}>
      <Badge tone={STATE_TONE[effective]}>
        {icon}
        {compact ? (effective === "not_connected" ? "Not connected" : label) : label}
      </Badge>
    </span>
  );
}

/**
 * Explains the provenance of the data on the page: why preview data is shown
 * (endpoint not connected, backend error, sign-in/lock) or warns when live
 * data was partially rejected by contract validation. Kept factual.
 */
export function PreviewNotice({
  reason,
  endpoint,
  checkedAt,
  state = "not_connected",
  warning,
  className,
}: {
  reason?: string;
  endpoint: string;
  checkedAt?: string;
  state?: ProvenanceState;
  warning?: string;
  className?: string;
}) {
  const checkedLabel = checkedAt
    ? ` · checked ${new Date(checkedAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" })} IST`
    : "";

  if (state === "live" && warning) {
    return (
      <div className={className}>
        <div className="flex flex-wrap items-start gap-x-3 gap-y-1.5 rounded-xl border border-warn/30 bg-warn-soft/50 px-4 py-3 text-xs leading-relaxed text-ink">
          <span className="inline-flex items-center gap-1.5 font-semibold text-warn">
            <TriangleAlert className="h-3.5 w-3.5" aria-hidden="true" />
            Partial data
          </span>
          <span className="text-muted">{warning}</span>
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-faint">
            <Database className="h-3 w-3" aria-hidden="true" />
            Endpoint: {endpoint}
            {checkedLabel}
          </span>
        </div>
      </div>
    );
  }

  if (state === "live") return null;

  const title =
    state === "error"
      ? "Backend error — preview data"
      : state === "unauthenticated"
        ? "Sign-in required — preview data"
        : state === "forbidden"
          ? "Locked — preview data"
          : state === "not_found"
            ? "Not found — preview data"
            : state === "not_connected"
              ? "Not connected — preview data"
              : "Preview data";

  const defaultReason =
    state === "unauthenticated"
      ? "Sign-in is required before live company data can be shown."
      : state === "forbidden"
        ? "Your role does not permit viewing live data for this module."
        : state === "error"
          ? "The backend request failed or returned an unexpected shape."
          : "This backend endpoint is not available yet.";
  const headline =
    state === "unauthenticated" || state === "forbidden"
      ? "The records below are sample data for layout review only."
      : "The records below are sample data for layout review only, not real company data.";

  const icon =
    state === "error" ? (
      <TriangleAlert className="h-3.5 w-3.5" aria-hidden="true" />
    ) : state === "unauthenticated" || state === "forbidden" ? (
      <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
    ) : (
      <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
    );

  return (
    <div className={className}>
      <div className="flex flex-wrap items-start gap-x-3 gap-y-1.5 rounded-xl border border-accent/25 bg-info-soft/60 px-4 py-3 text-xs leading-relaxed text-ink">
        <span className="inline-flex items-center gap-1.5 font-semibold text-lavender">
          {icon}
          {title}
        </span>
        <span className="text-muted">
          {reason || defaultReason} {headline}
        </span>
        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-faint">
          <Database className="h-3 w-3" aria-hidden="true" />
          Expected endpoint: {endpoint}
          {checkedLabel}
        </span>
      </div>
    </div>
  );
}
