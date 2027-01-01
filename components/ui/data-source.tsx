import { Database, FlaskConical, Radio } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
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
  const summary = `${reason ?? "This backend endpoint is not available yet."} Sample records for layout review.`;
  const disclaimer = `${summary} Not real company data.`;
  const checked = checkedAt
    ? new Date(checkedAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" })
    : undefined;

  return (
    <div
      className={cn(
        "glass-panel flex flex-wrap items-center gap-x-2.5 gap-y-1 rounded-xl border border-lavender-blue/15 px-3 py-2 text-[11.5px] leading-5",
        className,
      )}
    >
      <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-lavender-blue/12 px-2 py-0.5 text-[10.5px] font-semibold text-lavender-blue ring-1 ring-inset ring-lavender-blue/25">
        <FlaskConical className="h-3 w-3" aria-hidden="true" />
        Preview data
      </span>
      <span className="min-w-0 flex-1 basis-56 truncate text-muted" title={disclaimer}>
        {summary}
      </span>
      <span className="inline-flex shrink-0 items-center gap-1.5 font-mono text-[10.5px] text-faint">
        <Database className="h-3 w-3" aria-hidden="true" />
        <span className="hidden sm:inline">Expected endpoint:</span>
        {endpoint}
        {checked ? ` · checked ${checked} IST` : ""}
      </span>
    </div>
  );
}
