import { Database, Lock, ScrollText } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { DataSourceBadge, PreviewNotice } from "@/components/ui/data-source";
import { AuditLogExplorer } from "@/components/modules/audit-log-explorer";
import { getAuditLogs } from "@/lib/services/modules";
import { listLogOnlyAudit } from "@/lib/audit/store";
import { ENDPOINTS } from "@/lib/backend/endpoints";
import type { AuditLogEntry } from "@/lib/domain/types";

export const metadata = { title: "Audit Logs" };
export const dynamic = "force-dynamic";

export default async function AuditLogsPage() {
  const audit = await getAuditLogs();
  const auditConnected = audit.source === "live";

  const logOnlyEntries: AuditLogEntry[] = listLogOnlyAudit(50).map((a) => ({
    id: a.id,
    timestamp: a.timestamp,
    actorName: a.actorName,
    actorRole: a.actorRole,
    action: a.action,
    module: a.module,
    entity: `${a.entityType}:${a.entityId}`,
    result: a.result,
    ip: null,
    metadata: { ...a.metadata, requestId: a.requestId, persistence: a.persistence },
    persistence: "log-only",
  }));

  const combined: AuditLogEntry[] = [
    ...logOnlyEntries,
    ...audit.data.map((e) => ({ ...e, persistence: e.persistence ?? ("backend" as const) })),
  ].sort((a, b) => b.timestamp.localeCompare(a.timestamp));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Governance"
        title="Audit Logs"
        description="Searchable action trail with actor, module, entity, result and redacted metadata. Sensitive values never reach the browser."
        badge={<DataSourceBadge source={audit.source} state={audit.state} reason={audit.reason} />}
      />
      {audit.source === "preview" || audit.warning ? (
        <PreviewNotice
          reason={audit.reason}
          state={audit.state}
          warning={audit.warning}
          endpoint={`${ENDPOINTS.auditLogs} (GET list, POST append)`}
          checkedAt={audit.checkedAt}
        />
      ) : null}

      {!auditConnected ? (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-warn/30 bg-warn-soft/40 px-4 py-3 text-xs leading-relaxed text-muted"
        >
          <Database className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warn" aria-hidden="true" />
          <p>
            <span className="font-semibold text-ink">Audit not connected.</span> Durable audit persistence requires the backend{" "}
            <span className="font-mono text-ink">GET/POST {ENDPOINTS.auditLogs}</span> endpoints, which are not available yet.
            Sensitive attempts from this server are written to redacted structured server logs and shown below as{" "}
            <span className="font-semibold text-ink">Log only — not persisted</span>. They are not durable storage and clear when the
            server restarts.
          </p>
        </div>
      ) : null}

      <div className="flex items-start gap-2.5 rounded-xl border border-line bg-surface px-4 py-3 text-xs leading-relaxed text-muted">
        <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted" aria-hidden="true" />
        <p>
          <span className="font-semibold text-ink">Immutability:</span> durable entries are append-only and owned by the backend audit
          store. This dashboard never edits or deletes audit records. Entries captured in-process while the backend endpoint is
          unavailable are marked <span className="font-semibold text-ink">Log only — not persisted</span>.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-xs text-faint">
        <ScrollText className="h-3.5 w-3.5" aria-hidden="true" />
        <span>
          {combined.length} entries in view · {logOnlyEntries.length} log-only · {audit.data.length}{" "}
          {audit.source === "preview" ? "preview sample" : "backend"}
        </span>
      </div>

      <AuditLogExplorer entries={combined} />
    </div>
  );
}
