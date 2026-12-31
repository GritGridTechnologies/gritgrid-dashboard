import { NextResponse } from "next/server";
import { z } from "zod";
import { authorize } from "@/lib/api/auth";
import { recordAuditEvent } from "@/lib/api/audit";
import { roleLabel } from "@/lib/auth/permissions";

export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 8192;

const sendSchema = z
  .object({
    threadId: z.string().trim().min(1).max(64),
    recipientRef: z.string().trim().min(1).max(128),
    recipientLabel: z.string().trim().min(1).max(120),
    message: z.string().trim().min(1).max(1024),
    confirmed: z.literal(true),
  })
  .strict();

function jsonError(
  status: number,
  code: string,
  message: string,
  extra?: Record<string, unknown>,
) {
  return NextResponse.json(
    { ok: false, error: { code, message }, ...extra },
    { status, headers: { "cache-control": "no-store" } },
  );
}

/**
 * Guarded outbound WhatsApp send.
 *
 * Order of checks: content type → size → authenticated principal → capability →
 * input validation → provider. Every attempt is written to the audit log.
 * No messaging provider is connected, so this fails closed and never sends.
 */
export async function POST(request: Request) {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return jsonError(415, "unsupported_media_type", "Requests must use application/json.");
  }

  const declaredLength = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(declaredLength) && declaredLength > MAX_BODY_BYTES) {
    return jsonError(413, "payload_too_large", "The send request body is too large.");
  }

  const raw = await request.text();
  if (Buffer.byteLength(raw, "utf8") > MAX_BODY_BYTES) {
    return jsonError(413, "payload_too_large", "The send request body is too large.");
  }

  let payload: unknown = null;
  try {
    payload = JSON.parse(raw);
  } catch {
    payload = null;
  }
  const candidate =
    payload && typeof payload === "object" && !Array.isArray(payload)
      ? (payload as Record<string, unknown>)
      : null;
  const threadIdSafe = typeof candidate?.threadId === "string" ? candidate.threadId.slice(0, 64) : "unknown";
  const recipientRefSafe =
    typeof candidate?.recipientRef === "string" ? candidate.recipientRef.slice(0, 128) : "unknown";

  const authorization = await authorize("whatsapp.send", { apiBacked: false });
  const principal = authorization.principal;
  const actorId = principal?.id ?? "anonymous";
  const actorRole = principal ? roleLabel(principal.role) : "unauthenticated";

  if (!authorization.allowed) {
    const audit = recordAuditEvent({
      action: "whatsapp.message.send",
      module: "whatsapp",
      actorId,
      actorRole,
      targetType: "thread",
      targetId: threadIdSafe,
      result: authorization.code === "not_implemented" ? "pending" : "denied",
      outcomeDetail: authorization.message ?? "Send attempt denied.",
      metadata: { reasonCode: authorization.code, recipientRef: recipientRefSafe, messageBody: "not_recorded" },
    });
    const status = authorization.code === "unauthenticated" ? 401 : authorization.code === "forbidden" ? 403 : 501;
    return jsonError(status, authorization.code, authorization.message ?? "Send denied.", {
      audit: { id: audit.id, at: audit.at },
    });
  }

  if (!candidate) {
    return jsonError(400, "invalid_json", "The request body must be a JSON object.");
  }

  const parsed = sendSchema.safeParse(candidate);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((issue) => ({
      field: issue.path.join(".") || "request",
      message: issue.message,
    }));
    recordAuditEvent({
      action: "whatsapp.message.send",
      module: "whatsapp",
      actorId,
      actorRole,
      targetType: "thread",
      targetId: threadIdSafe,
      result: "denied",
      outcomeDetail: "Send request failed validation.",
      metadata: { reasonCode: "validation_error", recipientRef: recipientRefSafe, messageBody: "not_recorded" },
    });
    return jsonError(400, "validation_error", "The send request was invalid. Nothing was sent.", { issues });
  }

  // A valid, authorized, confirmed request still cannot be delivered: no provider is connected.
  const audit = recordAuditEvent({
    action: "whatsapp.message.send",
    module: "whatsapp",
    actorId,
    actorRole,
    targetType: "thread",
    targetId: parsed.data.threadId,
    result: "failed",
    outcomeDetail: "No messaging provider is connected; the message was not sent.",
    metadata: {
      reasonCode: "provider_not_connected",
      recipientRef: parsed.data.recipientRef,
      messageBody: "not_recorded",
      messageLength: String(parsed.data.message.length),
    },
  });
  return jsonError(501, "provider_not_connected", "No messaging provider is connected — the message was not sent.", {
    audit: { id: audit.id, at: audit.at },
  });
}
