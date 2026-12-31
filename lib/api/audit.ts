import "server-only";
import { randomUUID } from "node:crypto";
import type { ResultTone } from "@/lib/data/types";

export interface AuditEventInput {
  action: string;
  module: string;
  actorId: string;
  actorRole: string;
  targetType: string;
  targetId: string;
  result: ResultTone;
  outcomeDetail: string;
  metadata?: Record<string, string>;
}

export interface AuditEvent {
  id: string;
  at: string;
  action: string;
  module: string;
  actorId: string;
  actorRole: string;
  targetType: string;
  targetId: string;
  result: ResultTone;
  outcomeDetail: string;
  metadata: Record<string, string>;
}

/**
 * Emit a structured audit line for an attempted or completed action.
 * Message bodies are never written; only routing identifiers and outcome metadata.
 * A durable audit store is not connected yet — the event id is returned to the
 * caller so the attempt can be correlated in the UI.
 */
export function recordAuditEvent(input: AuditEventInput): AuditEvent {
  const event: AuditEvent = {
    id: `AUD-${randomUUID()}`,
    at: new Date().toISOString(),
    ...input,
    metadata: input.metadata ?? {},
  };
  console.info(JSON.stringify({ level: "audit", ...event }));
  return event;
}
