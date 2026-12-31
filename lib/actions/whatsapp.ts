"use server";

import { z } from "zod";
import { authorize } from "@/lib/auth/guards";
import { backendRequest } from "@/lib/backend/client";
import { ENDPOINTS } from "@/lib/backend/endpoints";
import { recordAuditAttempt } from "@/lib/audit/store";
import { backendFailureResult, idSchema, phoneSchema, validationError } from "@/lib/actions/schemas";
import { maskPhone } from "@/lib/security/redact";
import type { FormState } from "@/lib/actions/types";

const sendSchema = z
  .object({
    conversationId: z.string().trim().max(64).optional().or(z.literal("")),
    recipient: phoneSchema,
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
  })
  .superRefine((value, ctx) => {
    if (value.mode === "template") {
      if (!value.templateName) {
        ctx.addIssue({ code: "custom", path: ["templateName"], message: "Choose a template to send." });
      }
    } else if (!value.message) {
      ctx.addIssue({ code: "custom", path: ["message"], message: "Enter a reply message." });
    }
    if (value.conversationId && value.conversationId.length > 0) {
      const parsed = idSchema.safeParse(value.conversationId);
      if (!parsed.success) {
        ctx.addIssue({ code: "custom", path: ["conversationId"], message: "Invalid conversation identifier." });
      }
    }
  });

export async function sendWhatsAppMessage(_prev: FormState, formData: FormData): Promise<FormState> {
  const recipientInput = String(formData.get("recipient") ?? "");
  const masked = maskPhone(recipientInput);

  const auth = await authorize("whatsapp:send");
  if (!auth.ok) {
    recordAuditAttempt({
      actor: null,
      action: "whatsapp.message.send",
      module: "WhatsApp",
      entity: String(formData.get("conversationId") ?? "new"),
      outcome: "blocked",
      detail: auth.result.message,
      metadata: { recipient: masked },
    });
    return auth.result;
  }
  const actor = { id: auth.viewer.id, name: auth.viewer.name, role: auth.viewer.role };

  let variables: string[] = [];
  const rawVariables = formData.get("variables");
  if (typeof rawVariables === "string" && rawVariables.trim()) {
    try {
      const parsed = JSON.parse(rawVariables);
      if (Array.isArray(parsed)) variables = parsed.map((v) => String(v ?? ""));
    } catch {
      return {
        ok: false,
        code: "validation",
        message: "Please correct the highlighted fields and try again.",
        fieldErrors: { variables: ["Template variables were malformed."] },
      };
    }
  }

  const parsed = sendSchema.safeParse({
    conversationId: String(formData.get("conversationId") ?? "").trim(),
    recipient: recipientInput,
    mode: String(formData.get("mode") ?? "template"),
    templateName: String(formData.get("templateName") ?? "").trim(),
    variables,
    message: String(formData.get("message") ?? "").trim(),
    confirmed: String(formData.get("confirmed") ?? ""),
  });

  if (!parsed.success) {
    recordAuditAttempt({
      actor,
      action: "whatsapp.message.send",
      module: "WhatsApp",
      entity: String(formData.get("conversationId") ?? "new") || "new",
      outcome: "failed",
      detail: "Rejected by server-side validation before dispatch.",
      metadata: { recipient: masked, mode: String(formData.get("mode") ?? "") },
    });
    return validationError(parsed.error);
  }

  const { conversationId, recipient, mode, templateName, variables: vars, message, confirmed } = parsed.data;
  void confirmed;

  const body = {
    conversationId: conversationId || undefined,
    recipient,
    mode,
    templateName: mode === "template" ? templateName : undefined,
    variables: mode === "template" ? vars : undefined,
    message: mode === "reply" ? message : undefined,
  };

  const res = await backendRequest<{ messageId?: string; status?: string }>(ENDPOINTS.whatsappMessages, {
    method: "POST",
    body,
    timeoutMs: 12000,
  });

  if (!res.ok) {
    const result = backendFailureResult(res);
    recordAuditAttempt({
      actor,
      action: "whatsapp.message.send",
      module: "WhatsApp",
      entity: conversationId || "new",
      outcome: !result.ok && result.code === "not_configured" ? "blocked" : "failed",
      detail: result.message,
      metadata: { recipient: masked, mode, template: templateName || null, variableCount: vars.length },
    });
    return result;
  }

  const messageId = typeof res.data?.messageId === "string" ? res.data.messageId : undefined;
  const audit = recordAuditAttempt({
    actor,
    action: "whatsapp.message.send",
    module: "WhatsApp",
    entity: conversationId || "new",
    outcome: "completed",
    detail: "Message dispatched through the backend WhatsApp Cloud API adapter.",
    metadata: { recipient: masked, mode, template: templateName || null, variableCount: vars.length, messageId: messageId ?? null },
  });

  return {
    ok: true,
    data: { auditId: audit.id },
    message: messageId ? `Message accepted by backend (id ${messageId}).` : "Message accepted by the backend for delivery.",
  };
}
