import { describe, expect, it } from "vitest";
import {
  isE164,
  isWithinSessionWindow,
  requiresApprovalForSend,
  validateSendDraft,
  type WaSendDraft,
} from "@/lib/whatsapp/policy";
import type { WaConversation, WaTemplate } from "@/lib/domain/types";

const NOW = "2026-12-31T10:00:00.000Z";

const approvedTemplate: WaTemplate = {
  id: "tpl_1",
  name: "order_update",
  category: "utility",
  language: "en",
  status: "approved",
  body: "Order {{1}} is ready",
  variables: ["order"],
};

const marketingTemplate: WaTemplate = { ...approvedTemplate, id: "tpl_2", name: "festive_offer", category: "marketing" };

const recentConversation: WaConversation = {
  id: "conv_1",
  contactName: "Customer",
  phone: "+919820041122",
  status: "open",
  unread: 0,
  lastMessageAt: "2026-12-31T08:00:00.000Z",
  lastMessagePreview: "Hi",
  assignedTo: null,
  tags: [],
};

const staleConversation: WaConversation = { ...recentConversation, lastMessageAt: "2026-12-28T08:00:00.000Z" };

function draft(overrides: Partial<WaSendDraft>): WaSendDraft {
  return { recipient: "+919820041122", mode: "template", templateName: "order_update", variables: ["ORD-1"], ...overrides };
}

describe("WhatsApp send policy", () => {
  it("requires strict E.164 recipients", () => {
    expect(isE164("+919820041122")).toBe(true);
    expect(isE164("9820041122")).toBe(false);
    expect(isE164("+0123456789")).toBe(false);
    expect(isE164("+91 98200 41122")).toBe(false);
  });

  it("blocks invalid recipients and unknown templates", () => {
    const badPhone = validateSendDraft(draft({ recipient: "9820041122" }), { nowIso: NOW, template: approvedTemplate, conversation: null });
    expect(badPhone.ok).toBe(false);
    if (!badPhone.ok) expect(badPhone.field).toBe("recipient");

    const noTemplate = validateSendDraft(draft({ templateName: "missing" }), { nowIso: NOW, template: null, conversation: null });
    expect(noTemplate.ok).toBe(false);
  });

  it("allows only approved templates with matching variables", () => {
    const ok = validateSendDraft(draft({}), { nowIso: NOW, template: approvedTemplate, conversation: null });
    expect(ok.ok).toBe(true);

    const pending = validateSendDraft(draft({}), {
      nowIso: NOW,
      template: { ...approvedTemplate, status: "pending" },
      conversation: null,
    });
    expect(pending.ok).toBe(false);
    if (!pending.ok) expect(pending.message).toMatch(/approved/i);

    const mismatch = validateSendDraft(draft({ variables: [] }), { nowIso: NOW, template: approvedTemplate, conversation: null });
    expect(mismatch.ok).toBe(false);

    const emptyVar = validateSendDraft(draft({ variables: ["  "] }), { nowIso: NOW, template: approvedTemplate, conversation: null });
    expect(emptyVar.ok).toBe(false);
  });

  it("enforces the 24-hour session window for free-form replies", () => {
    expect(isWithinSessionWindow("2026-12-31T08:00:00.000Z", NOW)).toBe(true);
    expect(isWithinSessionWindow("2026-12-29T08:00:00.000Z", NOW)).toBe(false);
    expect(isWithinSessionWindow("not-a-date", NOW)).toBe(false);

    const inside = validateSendDraft(
      { recipient: "+919820041122", mode: "reply", variables: [], message: "Hello there" },
      { nowIso: NOW, template: null, conversation: recentConversation },
    );
    expect(inside.ok).toBe(true);

    const outside = validateSendDraft(
      { recipient: "+919820041122", mode: "reply", variables: [], message: "Hello there" },
      { nowIso: NOW, template: null, conversation: staleConversation },
    );
    expect(outside.ok).toBe(false);
    if (!outside.ok) expect(outside.message).toMatch(/24-hour/i);

    const noConversation = validateSendDraft(
      { recipient: "+919820041122", mode: "reply", variables: [], message: "Hello there" },
      { nowIso: NOW, template: null, conversation: null },
    );
    expect(noConversation.ok).toBe(false);
  });

  it("requires workflow approval only for marketing templates", () => {
    expect(requiresApprovalForSend("template", marketingTemplate)).toBe(true);
    expect(requiresApprovalForSend("template", approvedTemplate)).toBe(false);
    expect(requiresApprovalForSend("reply", null)).toBe(false);
  });
});
