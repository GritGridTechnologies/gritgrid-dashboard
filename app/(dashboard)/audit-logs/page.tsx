import { Lock, ScrollText } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { DataSourceBadge, PreviewNotice } from "@/components/ui/data-source";
import { AuditLogExplorer } from "@/components/modules/audit-log-explorer";
import { getAuditLogs } from "@/lib/services/modules";
import { listSessionAudit } from "@/lib/audit/store";
import { ENDPOINTS } from "@/lib/backend/endpoints";
import type { AuditLogEntry } from "@/lib/domain/types";
import { requireDashboardSession } from "@/lib/auth/guards";

export const metadata = { title: "Audit Logs" };
export const dynamic = "force-dynamic";

export default async function AuditLogsPage() {
  await requireDashboardSession();
  const audit = await getAuditLogs();

  const sessionEntries: AuditLogEntry[] = listSessionAudit(50).map((a) => ({
    id: a.id,
    timestamp: a.timestamp,
    actorName: a.actorName,
    actorRole: a.actorRole,
    action: a.action,
    module: a.module,
    entity: a.entity,
    result: a.outcome === "allowed" || a.outcome === "completed" ? "success" : a.outcome === "denied" ? "denied" : a.outcome === "blocked" ? "blocked" : "failed",
    ip: null,
    metadata: a.metadata,
    persistence: "session-memory",
  }));

  const combined: AuditLogEntry[] = [
    ...sessionEntries,
    ...audit.data.map((e) => ({ ...e, persistence: e.persistence ?? "durable" as const })),
  ].sort((a, b) => b.timestamp.localeCompare(a.timestamp));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Governance"
        title="Audit Logs"
        description="Searchable action trail with actor, module, entity, result and redacted metadata. Sensitive values never reach the browser."
        badge={<DataSourceBadge source={audit.source} reason={audit.reason} />}
      />
      {audit.source === "preview" ? (
        <PreviewNotice reason={audit.reason} endpoint={ENDPOINTS.auditLogs} checkedAt={audit.checkedAt} />
      ) : null}

      <div className="flex items-start gap-2.5 rounded-xl border border-line bg-surface px-4 py-3 text-xs leading-relaxed text-muted">
        <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted" aria-hidden="true" />
        <p>
          <span className="font-semibold text-ink">Immutability:</span> durable entries are append-only and owned by the backend audit
          store. This dashboard never edits or deletes audit records. Entries captured in-process while a backend endpoint is
          unavailable are marked <span className="font-semibold text-ink">Session</span> and clear when the server restarts.
        </p>
      </div>

      <div className="flex items-center gap-2 text-xs text-faint">
        <ScrollText className="h-3.5 w-3.5" aria-hidden="true" />
        <span>
          {combined.length} entries in view · {sessionEntries.length} session-captured · {audit.data.length} {audit.source === "preview" ? "preview" : "backend"}
        </span>
      </div>

      <AuditLogExplorer entries={combined} />
    </div>
  );
}
