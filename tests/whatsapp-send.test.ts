import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Sourced } from "@/lib/services/types";
import type { Approval, WaConversation, WaTemplate } from "@/lib/domain/types";

const mocks = vi.hoisted(() => ({
  probe: vi.fn(),
  backendRequest: vi.fn(),
  conversations: vi.fn(),
  templates: vi.fn(),
  approvals: vi.fn(),
}));

vi.mock("@/lib/backend/client", () => ({
  probeEndpointAvailability: mocks.probe,
  backendRequest: mocks.backendRequest,
  isEndpointKnownUnavailable: () => true,
  describeFailure: (failure: { code: string }) => `failure:${failure.code}`,
}));

vi.mock("@/lib/services/modules", () => ({
  getWhatsAppConversations: mocks.conversations,
  getWhatsAppTemplates: mocks.templates,
  getApprovals: mocks.approvals,
}));

import { executeWhatsAppSend, whatsappSendSchema, type WhatsAppSendInput } from "@/lib/whatsapp/send";
import { listLogOnlyAudit } from "@/lib/audit/store";

const VIEWER = { id: "u1", name: "Ops User", email: "ops@gritgrid.in", role: "operations" as const };

const now = Date.now();
const recentIso = new Date(now - 60 * 60 * 1000).toISOString();

const conversation: WaConversation = {
  id: "conv_1",
  contactName: "Customer",
  phone: "+919820041122",
  status: "open",
  unread: 0,
  lastMessageAt: recentIso,
  lastMessagePreview: "Hello",
  assignedTo: null,
  tags: [],
};

const approvedTemplate: WaTemplate = {
  id: "tpl_1",
  name: "order_update",
  category: "utility",
  language: "en",
  status: "approved",
  body: "Order {{1}} is ready",
  variables: ["order"],
};

function live<T>(data: T, endpoint = "/api/whatsapp/messages"): Sourced<T> {
  return { state: "live", source: "live", data, endpoint, checkedAt: new Date().toISOString(), status: 200, isSample: false };
}

function notConnected<T>(data: T, endpoint = "/api/whatsapp/messages"): Sourced<T> {
  return {
    state: "not_connected",
    source: "preview",
    data,
    endpoint,
    checkedAt: new Date().toISOString(),
    status: 404,
    reason: "This backend endpoint is not available yet.",
    isSample: true,
  };
}

const validInput: WhatsAppSendInput = {
  conversationId: "conv_1",
  recipient: "+919820041122",
  mode: "template",
  templateName: "order_update",
  variables: ["ORD-1"],
  message: "",
  confirmed: "true",
  consent: "true",
};

function newAuditCountBefore() {
  return listLogOnlyAudit(200).length;
}
function newAudits(before: number) {
  const all = listLogOnlyAudit(200);
  return all.slice(0, all.length - before);
}

beforeEach(() => {
  mocks.probe.mockReset();
  mocks.backendRequest.mockReset();
  mocks.conversations.mockReset();
  mocks.templates.mockReset();
  mocks.approvals.mockReset();
  mocks.probe.mockResolvedValue({ available: true, status: 200, reason: "Endpoint verified live.", requestId: "req_1", checkedAt: new Date().toISOString() });
  mocks.conversations.mockResolvedValue(live([conversation], "/api/whatsapp/conversations"));
  mocks.templates.mockResolvedValue(live([approvedTemplate], "/api/whatsapp/templates"));
});

describe("WhatsApp send confirmation schema", () => {
  it("requires explicit confirmation and consent", () => {
    expect(whatsappSendSchema.safeParse(validInput).success).toBe(true);
    expect(whatsappSendSchema.safeParse({ ...validInput, confirmed: "" }).success).toBe(false);
    expect(whatsappSendSchema.safeParse({ ...validInput, consent: "" }).success).toBe(false);
    expect(whatsappSendSchema.safeParse({ ...validInput, recipient: "9820041122" }).success).toBe(false);
  });
});

describe("executeWhatsAppSend gating and audit", () => {
  it("locks sending when the backend send endpoint is not verified", async () => {
    mocks.probe.mockResolvedValue({ available: false, status: 404, reason: "Not available", requestId: "r", checkedAt: new Date().toISOString() });
    const before = newAuditCountBefore();
    const result = await executeWhatsAppSend({ viewer: VIEWER, input: validInput });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.code).toBe("not_configured");
      expect(result.message).toMatch(/locked/i);
    }
    expect(mocks.backendRequest).not.toHaveBeenCalled();
    const audits = newAudits(before);
    expect(audits.some((entry) => entry.action === "whatsapp.message.send" && entry.result === "blocked")).toBe(true);
    expect(audits[0].metadata.recipient).not.toContain("9820041122");
  });

  it("locks sending when module data is not live", async () => {
    mocks.templates.mockResolvedValue(notConnected([approvedTemplate], "/api/whatsapp/templates"));
    const before = newAuditCountBefore();
    const result = await executeWhatsAppSend({ viewer: VIEWER, input: validInput });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.code).toBe("not_configured");
    expect(mocks.backendRequest).not.toHaveBeenCalled();
    expect(newAudits(before).some((entry) => entry.result === "blocked")).toBe(true);
  });

  it("rejects unapproved templates before dispatch", async () => {
    mocks.templates.mockResolvedValue(live([{ ...approvedTemplate, status: "pending" }], "/api/whatsapp/templates"));
    const before = newAuditCountBefore();
    const result = await executeWhatsAppSend({ viewer: VIEWER, input: validInput });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.code).toBe("validation");
      expect(result.fieldErrors?.templateName?.length).toBe(1);
    }
    expect(mocks.backendRequest).not.toHaveBeenCalled();
    expect(newAudits(before).some((entry) => entry.result === "failed")).toBe(true);
  });

  it("rejects free-form replies outside the 24-hour window", async () => {
    const stale = { ...conversation, lastMessageAt: new Date(now - 48 * 60 * 60 * 1000).toISOString() };
    mocks.conversations.mockResolvedValue(live([stale], "/api/whatsapp/conversations"));
    const result = await executeWhatsAppSend({
      viewer: VIEWER,
      input: { ...validInput, mode: "reply", templateName: "", variables: [], message: "Hello" },
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.message).toMatch(/24-hour/i);
    expect(mocks.backendRequest).not.toHaveBeenCalled();
  });

  it("requires an approved workflow approval for marketing templates", async () => {
    const marketing = { ...approvedTemplate, name: "festive_offer", category: "marketing" as const };
    mocks.templates.mockResolvedValue(live([marketing], "/api/whatsapp/templates"));
    mocks.approvals.mockResolvedValue(notConnected([], "/api/approvals"));
    const result = await executeWhatsAppSend({
      viewer: VIEWER,
      input: { ...validInput, templateName: "festive_offer" },
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.code).toBe("not_configured");
      expect(result.message).toMatch(/approvals endpoint/i);
    }
    expect(mocks.backendRequest).not.toHaveBeenCalled();

    const approval: Approval = {
      id: "apr_1",
      ref: "conv_1",
      title: "Marketing send",
      type: "whatsapp_send",
      module: "WhatsApp",
      requesterName: "Ops",
      requesterRole: "operations",
      risk: "medium",
      details: "",
      submittedAt: new Date().toISOString(),
      status: "approved",
      decidedAt: new Date().toISOString(),
      decidedBy: "Admin",
      decisionReason: null,
    };
    mocks.approvals.mockResolvedValue(live([approval], "/api/approvals"));
    mocks.backendRequest.mockResolvedValue({
      ok: true,
      data: { messageId: "wamid.9", status: "queued" },
      status: 202,
      latencyMs: 20,
      endpoint: "/api/whatsapp/messages",
      requestId: "req_9",
      attempts: 1,
    });
    const allowed = await executeWhatsAppSend({
      viewer: VIEWER,
      input: { ...validInput, templateName: "festive_offer" },
    });
    expect(allowed.ok).toBe(true);
  });

  it("dispatches with idempotency key, audits attempt + result and reports only backend status", async () => {
    mocks.backendRequest.mockResolvedValue({
      ok: true,
      data: { messageId: "wamid.1", status: "queued" },
      status: 202,
      latencyMs: 25,
      endpoint: "/api/whatsapp/messages",
      requestId: "req_1",
      attempts: 1,
    });
    const before = newAuditCountBefore();
    const result = await executeWhatsAppSend({ viewer: VIEWER, input: validInput, requestId: "corr_1" });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.deliveryStatus).toBe("queued");
      expect(result.messageId).toBe("wamid.1");
      expect(result.message).toMatch(/queued/);
    }
    expect(mocks.backendRequest).toHaveBeenCalledTimes(1);
    const [, options] = mocks.backendRequest.mock.calls[0];
    expect(options.method).toBe("POST");
    expect(options.idempotencyKey).toBe("corr_1");
    expect(options.body).toMatchObject({ recipient: "+919820041122", mode: "template", templateName: "order_update" });

    const audits = newAudits(before);
    expect(audits.some((entry) => entry.result === "attempted")).toBe(true);
    expect(audits.some((entry) => entry.result === "success" && entry.metadata.deliveryStatus === "queued")).toBe(true);
  });

  it("does not claim delivery when the backend omits a status", async () => {
    mocks.backendRequest.mockResolvedValue({
      ok: true,
      data: { messageId: "wamid.2" },
      status: 200,
      latencyMs: 15,
      endpoint: "/api/whatsapp/messages",
      requestId: "req_2",
      attempts: 1,
    });
    const result = await executeWhatsAppSend({ viewer: VIEWER, input: validInput });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.deliveryStatus).toBeUndefined();
      expect(result.message).toMatch(/has not been reported/i);
      expect(result.message).not.toMatch(/delivered|read/i);
    }
  });

  it("reports a backend failed status as a failure", async () => {
    mocks.backendRequest.mockResolvedValue({
      ok: true,
      data: { messageId: "wamid.3", status: "failed" },
      status: 200,
      latencyMs: 15,
      endpoint: "/api/whatsapp/messages",
      requestId: "req_3",
      attempts: 1,
    });
    const before = newAuditCountBefore();
    const result = await executeWhatsAppSend({ viewer: VIEWER, input: validInput });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.message).toMatch(/failed/i);
    expect(newAudits(before).some((entry) => entry.result === "failed")).toBe(true);
  });

  it("maps a backend transport failure to not_configured when the endpoint disappears", async () => {
    mocks.backendRequest.mockResolvedValue({
      ok: false,
      error: { code: "not_found", status: 404, message: "not found", retryable: false },
      status: 404,
      latencyMs: 10,
      endpoint: "/api/whatsapp/messages",
      requestId: "req_4",
      attempts: 1,
    });
    const result = await executeWhatsAppSend({ viewer: VIEWER, input: validInput });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.code).toBe("not_configured");
  });
});
