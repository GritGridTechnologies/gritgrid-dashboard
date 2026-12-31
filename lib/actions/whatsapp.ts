"use server";

import { authorize } from "@/lib/auth/guards";
import { writeAudit } from "@/lib/audit/store";
import { validationError } from "@/lib/actions/schemas";
import { executeWhatsAppSend, whatsappSendSchema } from "@/lib/whatsapp/send";
import { maskPhone } from "@/lib/security/redact";
import type { FormState } from "@/lib/actions/types";

export async function sendWhatsAppMessage(_prev: FormState, formData: FormData): Promise<FormState> {
  const requestId = crypto.randomUUID();
  const recipientInput = String(formData.get("recipient") ?? "");
  const masked = maskPhone(recipientInput);
  const conversationId = String(formData.get("conversationId") ?? "").trim();

  const auth = await authorize("whatsapp:send");
  if (!auth.ok) {
    await writeAudit({
      actor: null,
      action: "whatsapp.message.send",
      module: "WhatsApp",
      entityType: "conversation",
      entityId: conversationId || "new",
      result: "blocked",
      detail: auth.result.message,
      metadata: { recipient: masked },
      requestId,
    });
    return auth.result;
  }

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

  const parsed = whatsappSendSchema.safeParse({
    conversationId,
    recipient: recipientInput,
    mode: String(formData.get("mode") ?? "template"),
    templateName: String(formData.get("templateName") ?? "").trim(),
    variables,
    message: String(formData.get("message") ?? "").trim(),
    confirmed: String(formData.get("confirmed") ?? ""),
    consent: String(formData.get("consent") ?? ""),
  });

  if (!parsed.success) {
    await writeAudit({
      actor: { id: auth.viewer.id, name: auth.viewer.name, role: auth.viewer.role },
      action: "whatsapp.message.send",
      module: "WhatsApp",
      entityType: "conversation",
      entityId: conversationId || "new",
      result: "failed",
      detail: "Rejected by server-side validation before dispatch.",
      metadata: { recipient: masked, mode: String(formData.get("mode") ?? "") },
      requestId,
    });
    return validationError(parsed.error);
  }

  const result = await executeWhatsAppSend({
    viewer: auth.viewer,
    input: parsed.data,
    requestId,
  });

  if (!result.ok) {
    return {
      ok: false,
      code: result.code,
      message: result.message,
      fieldErrors: result.fieldErrors,
    };
  }

  return {
    ok: true,
    data: {
      auditId: result.auditId,
      auditPersisted: result.auditPersisted,
      messageId: result.messageId,
      deliveryStatus: result.deliveryStatus,
    },
    message: result.message,
  };
}
