import { Database, FlaskConical, Radio } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { DataSource } from "@/lib/services/types";

/**
 * Visible provenance label. `preview` must always be shown when sample data
 * is rendered in place of a backend response.
 */
export function DataSourceBadge({
  source,
  reason,
  compact = false,
}: {
  source: DataSource;
  reason?: string;
  compact?: boolean;
}) {
  if (source === "live") {
    return (
      <span title="Loaded from the GritGrid backend in this request.">
        <Badge tone="success">
          <Radio className="h-3 w-3" aria-hidden="true" />
          {compact ? "Live" : "Live backend"}
        </Badge>
      </span>
    );
  }
  return (
    <span title={reason ?? "Backend endpoint not available; showing clearly-labelled preview data."}>
      <Badge tone="info">
        <FlaskConical className="h-3 w-3" aria-hidden="true" />
        {compact ? "Preview" : "Preview data"}
      </Badge>
    </span>
  );
}

/**
 * Explains why preview data is being displayed and what the backend needs to
 * provide. Kept factual so no screen pretends to be connected.
 */
export function PreviewNotice({
  reason,
  endpoint,
  checkedAt,
  className,
}: {
  reason?: string;
  endpoint: string;
  checkedAt?: string;
  className?: string;
}) {
  return (
    <div className={className}>
      <div className="flex flex-wrap items-start gap-x-3 gap-y-1.5 rounded-xl border border-accent/25 bg-info-soft/60 px-4 py-3 text-xs leading-relaxed text-ink">
        <span className="inline-flex items-center gap-1.5 font-semibold text-lavender">
          <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
          Preview data
        </span>
        <span className="text-muted">
          {reason ?? "This backend endpoint is not available yet."} Records below are sample data for layout review, not real company data.
        </span>
        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-faint">
          <Database className="h-3 w-3" aria-hidden="true" />
          Expected endpoint: {endpoint}
          {checkedAt ? ` · checked ${new Date(checkedAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" })} IST` : ""}
        </span>
      </div>
    </div>
  );
}
