import "server-only";
import { z } from "zod";
import { backendFailureResult, idSchema } from "@/lib/actions/schemas";
import type { ActionErrorCode } from "@/lib/actions/types";
import { writeAudit } from "@/lib/audit/store";
import { backendRequest, describeFailure, probeEndpointAvailability } from "@/lib/backend/client";
import { ENDPOINTS } from "@/lib/backend/endpoints";
import { parseObject } from "@/lib/contracts/common";
import type { Viewer } from "@/lib/auth/session";
import { maskPhone } from "@/lib/security/redact";
import { getApprovals, getWhatsAppConversations, getWhatsAppTemplates } from "@/lib/services/modules";
import { isE164, requiresApprovalForSend, validateSendDraft, type WaSendMode } from "@/lib/whatsapp/policy";

export const whatsappSendSchema = z
  .object({
    conversationId: z.string().trim().max(64).optional().or(z.literal("")),
    recipient: z
      .string()
      .trim()
      .refine((value) => isE164(value), "Recipient must be a valid E.164 phone number (e.g. +919820041122)."),
    mode: z.enum(["template", "reply"]),
    templateName: z
      .string()
      .trim()
      .max(64)
      .regex(/^[a-z0-9_]*$/, "Template name may only contain lowercase letters, numbers and underscores")
      .optional()
      .or(z.literal("")),
    variables: z.array(z.string().max(300)).max(10),
    message: z.string().trim().max(1024).optional().or(z.literal("")),
    confirmed: z.literal("true", "Explicit confirmation is required before sending"),
    consent: z.literal("true", "Recipient consent confirmation is required before sending"),
  })
  .superRefine((value, ctx) => {
    if (value.mode === "template" && !value.templateName) {
      ctx.addIssue({ code: "custom", path: ["templateName"], message: "Choose a template to send." });
    }
    if (value.mode === "reply" && !value.message) {
      ctx.addIssue({ code: "custom", path: ["message"], message: "Enter a reply message." });
    }
    if (value.conversationId) {
      const parsed = idSchema.safeParse(value.conversationId);
      if (!parsed.success) {
        ctx.addIssue({ code: "custom", path: ["conversationId"], message: "Invalid conversation identifier." });
      }
    }
  });

export type WhatsAppSendInput = z.infer<typeof whatsappSendSchema>;

const sendResponseSchema = z.object({
  messageId: z
    .union([z.string(), z.number()])
    .transform((value) => String(value))
    .optional()
    .catch(undefined),
  id: z
    .union([z.string(), z.number()])
    .transform((value) => String(value))
    .optional()
    .catch(undefined),
  status: z.string().optional().catch(undefined),
});

const KNOWN_STATUSES = new Set(["queued", "sent", "delivered", "read", "failed"]);

export type WhatsAppSendResult =
  | {
      ok: true;
      auditId: string;
      auditPersisted: boolean;
      messageId?: string;
      deliveryStatus?: string;
      message: string;
    }
  | { ok: false; code: ActionErrorCode; message: string; fieldErrors?: Record<string, string[]> };

/**
 * Executes a WhatsApp send only when ALL prerequisites hold:
 * verified session + permission (checked by the action), verified live send
 * endpoint, live conversation/template data, E.164 recipient, template or
 * 24-hour session policy, approval for marketing templates, explicit
 * confirmation + consent (schema) and audit recording of the attempt. The
 * returned status is only ever what the backend actually reported.
 */
export async function executeWhatsAppSend(params: {
  viewer: Viewer;
  input: WhatsAppSendInput;
  requestId?: string;
}): Promise<WhatsAppSendResult> {
  const { viewer, input } = params;
  const actor = { id: viewer.id, name: viewer.name, role: viewer.role };
  const recipientMasked = maskPhone(input.recipient);
  const entityId = input.conversationId || "new";
  const mode: WaSendMode = input.mode;

  const baseMetadata = {
    recipient: recipientMasked,
    mode,
    template: input.templateName || null,
    variableCount: input.variables.length,
  };

  const block = async (
    code: ActionErrorCode,
    detail: string,
    metadata: Record<string, unknown> = {},
  ): Promise<WhatsAppSendResult> => {
    await writeAudit({
      actor,
      action: "whatsapp.message.send",
      module: "WhatsApp",
      entityType: "conversation",
      entityId,
      result: code === "validation" ? "failed" : "blocked",
      detail,
      metadata: { ...baseMetadata, ...metadata },
      requestId: params.requestId,
    });
    return { ok: false, code, message: detail };
  };

  // 1. The send endpoint must be verified live (GET on the same resource).
  const probe = await probeEndpointAvailability(ENDPOINTS.whatsappMessages, params.requestId);
  if (!probe.available) {
    return block(
      "not_configured",
      `WhatsApp sending is locked: the backend messages endpoint (${ENDPOINTS.whatsappMessages}) could not be verified (${probe.reason}). Nothing was sent.`,
      { probeStatus: probe.status },
    );
  }

  // 2. Policy inputs must come from live backend reads, never preview data.
  const [conversations, templates] = await Promise.all([getWhatsAppConversations(), getWhatsAppTemplates()]);

  if (conversations.source !== "live") {
    return block(
      "not_configured",
      `WhatsApp sending is locked: conversation data is not live (${conversations.reason ?? "preview data"}). Nothing was sent.`,
    );
  }
  if (mode === "template" && templates.source !== "live") {
    return block(
      "not_configured",
      `WhatsApp sending is locked: the live template list is not available (${templates.reason ?? "preview data"}). Nothing was sent.`,
    );
  }

  const conversation = input.conversationId
    ? conversations.data.find((item) => item.id === input.conversationId) ?? null
    : null;
  const template =
    mode === "template" ? templates.data.find((item) => item.name === input.templateName) ?? null : null;

  // 3. E.164, template approval and 24-hour session policy.
  const policy = validateSendDraft(
    {
      conversationId: input.conversationId,
      recipient: input.recipient,
      mode,
      templateName: input.templateName || undefined,
      variables: input.variables,
      message: input.message,
    },
    { nowIso: new Date().toISOString(), template, conversation },
  );
  if (!policy.ok) {
    await writeAudit({
      actor,
      action: "whatsapp.message.send",
      module: "WhatsApp",
      entityType: "conversation",
      entityId,
      result: "failed",
      detail: policy.message,
      metadata: baseMetadata,
      requestId: params.requestId,
    });
    return { ok: false, code: "validation", message: policy.message, fieldErrors: policy.field ? { [policy.field]: [policy.message] } : undefined };
  }

  // 4. Marketing templates require an approved workflow approval.
  if (requiresApprovalForSend(mode, policy.template)) {
    const approvals = await getApprovals();
    if (approvals.source !== "live") {
      return block(
        "not_configured",
        "Marketing template sends require an approved WhatsApp approval record, but the approvals endpoint (/api/approvals) is not connected. Nothing was sent.",
      );
    }
    const matched = approvals.data.find(
      (approval) =>
        approval.type === "whatsapp_send" &&
        approval.status === "approved" &&
        (approval.ref === (input.conversationId || input.recipient) || approval.ref === input.recipient),
    );
    if (!matched) {
      return block(
        "forbidden",
        "Marketing template sends require an approved WhatsApp approval record for this recipient/conversation. Submit an approval request first. Nothing was sent.",
      );
    }
  }

  // 5. Record the dispatch attempt before calling the backend.
  const preAudit = await writeAudit({
    actor,
    action: "whatsapp.message.send",
    module: "WhatsApp",
    entityType: "conversation",
    entityId,
    result: "attempted",
    detail: "All preconditions passed; dispatch requested from the backend WhatsApp adapter.",
    metadata: baseMetadata,
    requestId: params.requestId,
  });

  const body = {
    conversationId: input.conversationId || undefined,
    recipient: input.recipient,
    mode,
    templateName: mode === "template" ? input.templateName : undefined,
    variables: mode === "template" ? input.variables : undefined,
    message: mode === "reply" ? input.message : undefined,
  };

  const res = await backendRequest<unknown>(ENDPOINTS.whatsappMessages, {
    method: "POST",
    body,
    timeoutMs: 12_000,
    retries: 0,
    requestId: preAudit.requestId,
    idempotencyKey: preAudit.requestId,
  });

  if (!res.ok) {
    const result = backendFailureResult(res);
    const message = result.ok ? "The backend rejected the send. Nothing was sent." : result.message;
    await writeAudit({
      actor,
      action: "whatsapp.message.send",
      module: "WhatsApp",
      entityType: "conversation",
      entityId,
      result: res.error.code === "not_configured" || res.error.code === "not_found" ? "blocked" : "failed",
      detail: `Backend did not accept the send: ${describeFailure(res.error)}`,
      metadata: { ...baseMetadata, backendCode: res.error.code, backendStatus: res.status },
      requestId: preAudit.requestId,
    });
    return result.ok
      ? { ok: false, code: "backend_unavailable", message }
      : { ok: false, code: result.code, message: result.message, fieldErrors: result.fieldErrors };
  }

  const parsed = parseObject(sendResponseSchema, res.data);
  const messageId = parsed.ok ? (parsed.data.messageId ?? parsed.data.id) : undefined;
  const rawStatus = parsed.ok && parsed.data.status ? parsed.data.status.trim().toLowerCase() : undefined;
  const status = rawStatus && KNOWN_STATUSES.has(rawStatus) ? rawStatus : undefined;

  if (status === "failed") {
    await writeAudit({
      actor,
      action: "whatsapp.message.send",
      module: "WhatsApp",
      entityType: "conversation",
      entityId,
      result: "failed",
      detail: "Backend reported the WhatsApp message as failed.",
      metadata: { ...baseMetadata, messageId: messageId ?? null, backendStatus: res.status, deliveryStatus: "failed" },
      requestId: preAudit.requestId,
    });
    return {
      ok: false,
      code: "backend_unavailable",
      message: "The backend reported the WhatsApp message as failed. No delivery is claimed.",
    };
  }

  const audit = await writeAudit({
    actor,
    action: "whatsapp.message.send",
    module: "WhatsApp",
    entityType: "conversation",
    entityId,
    result: "success",
    detail: status
      ? `Backend accepted the send and reported status "${status}".`
      : "Backend accepted the send without reporting a delivery status.",
    metadata: { ...baseMetadata, messageId: messageId ?? null, backendStatus: res.status, deliveryStatus: status ?? null },
    requestId: preAudit.requestId,
  });

  const idSuffix = messageId ? ` (id ${messageId})` : "";
  const message = status
    ? `Backend reported the message as ${status}${idSuffix}.`
    : `Backend accepted the message${idSuffix}; delivery status has not been reported yet.`;

  return {
    ok: true,
    auditId: audit.id,
    auditPersisted: audit.persistence === "backend",
    messageId,
    deliveryStatus: status,
    message,
  };
}
