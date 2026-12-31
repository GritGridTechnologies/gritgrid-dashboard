import type { WaConversation, WaTemplate } from "@/lib/domain/types";

/**
 * Pure WhatsApp send policy. Every rule here is enforced server-side by
 * lib/whatsapp/send.ts; the UI mirrors the same rules for early feedback only.
 */

export type WaSendMode = "reply" | "template";

export type WaSendDraft = {
  conversationId?: string;
  recipient: string;
  mode: WaSendMode;
  templateName?: string;
  variables: string[];
  message?: string;
};

export type PolicyFailure = { ok: false; code: "validation" | "forbidden" | "not_configured"; field?: string; message: string };
export type PolicySuccess = { ok: true; template: WaTemplate | null; conversation: WaConversation | null };
export type PolicyResult = PolicySuccess | PolicyFailure;

export const SESSION_WINDOW_MS = 24 * 60 * 60 * 1000;
export const MAX_REPLY_LENGTH = 1024;
export const MAX_VARIABLE_LENGTH = 300;

export function isE164(value: string): boolean {
  return /^\+[1-9]\d{7,14}$/.test(value.trim());
}

/** Marketing templates require an approved workflow approval before dispatch. */
export function requiresApprovalForSend(mode: WaSendMode, template: WaTemplate | null): boolean {
  return mode === "template" && template?.category === "marketing";
}

export function isWithinSessionWindow(lastMessageAt: string, nowIso: string): boolean {
  const last = Date.parse(lastMessageAt);
  const now = Date.parse(nowIso);
  if (Number.isNaN(last) || Number.isNaN(now)) return false;
  return now >= last && now - last <= SESSION_WINDOW_MS;
}

export function validateSendDraft(
  draft: WaSendDraft,
  ctx: { nowIso: string; template: WaTemplate | null; conversation: WaConversation | null },
): PolicyResult {
  if (!isE164(draft.recipient)) {
    return { ok: false, code: "validation", field: "recipient", message: "Recipient must be a valid E.164 phone number (e.g. +919820041122)." };
  }

  if (draft.mode === "template") {
    const template = ctx.template;
    if (!draft.templateName || !template) {
      return { ok: false, code: "validation", field: "templateName", message: "Choose an approved template from the live backend template list." };
    }
    if (template.status !== "approved") {
      return { ok: false, code: "validation", field: "templateName", message: `Template "${template.name}" is ${template.status}; only approved templates can be sent.` };
    }
    if (draft.variables.length !== template.variables.length) {
      return { ok: false, code: "validation", field: "variables", message: `Template "${template.name}" expects ${template.variables.length} variable(s).` };
    }
    const badVariable = draft.variables.find((value) => !value.trim() || value.length > MAX_VARIABLE_LENGTH);
    if (badVariable !== undefined) {
      return { ok: false, code: "validation", field: "variables", message: `Every template variable must be filled and at most ${MAX_VARIABLE_LENGTH} characters.` };
    }
    return { ok: true, template, conversation: ctx.conversation };
  }

  // Free-form reply: needs a live conversation inside the 24-hour session window.
  const message = (draft.message ?? "").trim();
  if (!message) {
    return { ok: false, code: "validation", field: "message", message: "Enter a reply message." };
  }
  if (message.length > MAX_REPLY_LENGTH) {
    return { ok: false, code: "validation", field: "message", message: `Messages are limited to ${MAX_REPLY_LENGTH} characters.` };
  }
  if (!ctx.conversation) {
    return {
      ok: false,
      code: "validation",
      field: "conversationId",
      message: "Free-form replies require an existing conversation from the live backend.",
    };
  }
  if (!isWithinSessionWindow(ctx.conversation.lastMessageAt, ctx.nowIso)) {
    return {
      ok: false,
      code: "validation",
      field: "message",
      message: "The 24-hour customer service window for this conversation has closed. Send an approved template instead.",
    };
  }
  return { ok: true, template: null, conversation: ctx.conversation };
}
