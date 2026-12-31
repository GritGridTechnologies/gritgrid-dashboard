import "server-only";
import { redactValue, redactString } from "@/lib/security/redact";

export type AuditOutcome = "allowed" | "blocked" | "denied" | "failed" | "completed";

export type AuditAttempt = {
  id: string;
  timestamp: string;
  actorId: string;
  actorName: string;
  actorRole: string;
  action: string;
  module: string;
  entity: string;
  outcome: AuditOutcome;
  detail: string;
  metadata: Record<string, unknown>;
  /** Attempts recorded in this server process are not persisted to durable storage. */
  persistence: "session-memory";
};

const MAX_ENTRIES = 200;
type AuditStore = { entries: AuditAttempt[] };
const globalStore = globalThis as unknown as { __ggSessionAudit?: AuditStore };

function store(): AuditStore {
  if (!globalStore.__ggSessionAudit) globalStore.__ggSessionAudit = { entries: [] };
  return globalStore.__ggSessionAudit;
}

/**
 * Records an audited attempt for sensitive operations (WhatsApp sends,
 * approvals, workflow actions). Durable audit is owned by the backend when
 * configured; this in-process buffer guarantees the attempt is still captured
 * and surfaced (clearly labelled) while the backend endpoint is unavailable.
 */
export function recordAuditAttempt(input: {
  actor?: { id: string; name: string; role: string } | null;
  action: string;
  module: string;
  entity: string;
  outcome: AuditOutcome;
  detail: string;
  metadata?: Record<string, unknown>;
}): AuditAttempt {
  const entry: AuditAttempt = {
    id: `sa_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`,
    timestamp: new Date().toISOString(),
    actorId: input.actor?.id ?? "anonymous",
    actorName: input.actor?.name ?? "Unauthenticated request",
    actorRole: input.actor?.role ?? "none",
    action: input.action,
    module: input.module,
    entity: input.entity,
    outcome: input.outcome,
    detail: redactString(input.detail),
    metadata: (redactValue(input.metadata ?? {}) as Record<string, unknown>) ?? {},
    persistence: "session-memory",
  };
  const s = store();
  s.entries.unshift(entry);
  if (s.entries.length > MAX_ENTRIES) s.entries.length = MAX_ENTRIES;
  return entry;
}

export function listSessionAudit(limit = 25): AuditAttempt[] {
  return store().entries.slice(0, limit);
}
