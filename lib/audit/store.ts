import "server-only";
import { backendRequest, isEndpointKnownUnavailable } from "@/lib/backend/client";
import { ENDPOINTS } from "@/lib/backend/endpoints";
import { redactString, redactValue } from "@/lib/security/redact";

export type AuditResult = "success" | "denied" | "failed" | "blocked" | "attempted";

export type AuditActor = { id: string; name: string; role: string } | null;

export type AuditEvent = {
  id: string;
  timestamp: string;
  actorId: string;
  actorName: string;
  actorRole: string;
  action: string;
  module: string;
  entityType: string;
  entityId: string;
  result: AuditResult;
  detail: string;
  requestId: string;
  metadata: Record<string, unknown>;
  /**
   * "backend" = accepted by the backend audit endpoint.
   * "log-only" = backend audit is not connected; the attempt was written to
   * structured server logs only and is NOT durably persisted.
   */
  persistence: "backend" | "log-only";
};

export type AuditInput = {
  actor?: AuditActor;
  action: string;
  module: string;
  entityType?: string;
  entityId?: string;
  /** Legacy single field; split into entityType/entityId when provided. */
  entity?: string;
  result: AuditResult;
  detail: string;
  metadata?: Record<string, unknown>;
  requestId?: string;
};

const MAX_ATTEMPTS = 200;
type AuditStore = { attempts: AuditEvent[] };
const globalStore = globalThis as unknown as { __ggAuditAttempts?: AuditStore };

function store(): AuditStore {
  if (!globalStore.__ggAuditAttempts) globalStore.__ggAuditAttempts = { attempts: [] };
  return globalStore.__ggAuditAttempts;
}

function splitEntity(input: AuditInput): { entityType: string; entityId: string } {
  if (input.entityType || input.entityId) {
    return { entityType: input.entityType ?? input.module.toLowerCase(), entityId: input.entityId ?? "" };
  }
  const raw = (input.entity ?? "").trim();
  if (raw.includes(":")) {
    const [type, ...rest] = raw.split(":");
    return { entityType: type || input.module.toLowerCase(), entityId: rest.join(":") || raw };
  }
  return { entityType: input.module.toLowerCase(), entityId: raw || "unknown" };
}

function buildEvent(input: AuditInput, persistence: AuditEvent["persistence"]): AuditEvent {
  const { entityType, entityId } = splitEntity(input);
  const metadata = (redactValue(input.metadata ?? {}) as Record<string, unknown>) ?? {};
  return {
    id: `aud_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`,
    timestamp: new Date().toISOString(),
    actorId: input.actor?.id ?? "anonymous",
    actorName: input.actor?.name ?? "Unauthenticated request",
    actorRole: input.actor?.role ?? "none",
    action: input.action.slice(0, 120),
    module: input.module.slice(0, 80),
    entityType: entityType.slice(0, 80),
    entityId: entityId.slice(0, 120),
    result: input.result,
    detail: redactString(input.detail).slice(0, 400),
    requestId: input.requestId ?? crypto.randomUUID(),
    metadata,
    persistence,
  };
}

function logAuditEvent(event: AuditEvent): void {
  try {
    console.info(JSON.stringify({ scope: "gritgrid-audit", event: "audit.record", ...event }));
  } catch {
    // Structured logging must never break an action.
  }
}

/**
 * Records a sensitive action. The attempt is always emitted as one structured
 * server log line (redacted). When the backend audit endpoint is connected and
 * accepts `POST /api/audit-logs`, the entry is durably persisted and marked
 * `persistence: "backend"`. Otherwise it stays `persistence: "log-only"` and is
 * kept only in a bounded in-process buffer for display — never presented as
 * durable storage.
 */
export async function writeAudit(input: AuditInput): Promise<AuditEvent> {
  const draft = buildEvent(input, "log-only");
  logAuditEvent(draft);

  if (isEndpointKnownUnavailable(ENDPOINTS.auditLogs)) {
    rememberLogOnly(draft);
    return draft;
  }

  const res = await backendRequest<unknown>(ENDPOINTS.auditLogs, {
    method: "POST",
    requestId: draft.requestId,
    body: {
      actorId: draft.actorId,
      actorName: draft.actorName,
      actorRole: draft.actorRole,
      action: draft.action,
      module: draft.module,
      entityType: draft.entityType,
      entityId: draft.entityId,
      result: draft.result,
      detail: draft.detail,
      metadata: draft.metadata,
      requestId: draft.requestId,
      timestamp: draft.timestamp,
    },
  });

  if (res.ok) {
    return { ...draft, persistence: "backend" };
  }

  rememberLogOnly(draft);
  return draft;
}

function rememberLogOnly(event: AuditEvent): void {
  const s = store();
  s.attempts.unshift(event);
  if (s.attempts.length > MAX_ATTEMPTS) s.attempts.length = MAX_ATTEMPTS;
}

/** Log-only attempts captured in this server process (never durable). */
export function listLogOnlyAudit(limit = 50): AuditEvent[] {
  return store().attempts.slice(0, limit);
}

export function auditPersistenceLabel(persistence: AuditEvent["persistence"]): string {
  return persistence === "backend" ? "Backend audit" : "Log only — not persisted";
}
