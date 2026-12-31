import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  backendRequest: vi.fn(),
  unavailable: vi.fn(() => true),
}));

vi.mock("@/lib/backend/client", () => ({
  backendRequest: mocks.backendRequest,
  isEndpointKnownUnavailable: mocks.unavailable,
}));

import { listLogOnlyAudit, writeAudit } from "@/lib/audit/store";

beforeEach(() => {
  mocks.backendRequest.mockReset();
  mocks.unavailable.mockReset();
  mocks.unavailable.mockReturnValue(true);
});

describe("audit foundation", () => {
  it("redacts sensitive metadata and bearer tokens before logging", async () => {
    const before = listLogOnlyAudit(200).length;
    const event = await writeAudit({
      actor: { id: "u1", name: "Ops", role: "operations" },
      action: "settings.security.update",
      module: "Settings",
      entityType: "settings_section",
      entityId: "security",
      result: "success",
      detail: "Rejected Authorization: Bearer abc.def.ghi for token=supersecret",
      metadata: { accessToken: "abc123", apiKey: "key-123", nested: { cookie: "sid=xyz" }, note: "safe" },
      requestId: "req_audit_1",
    });

    expect(event.persistence).toBe("log-only");
    expect(event.detail).not.toContain("abc.def.ghi");
    expect(event.detail).not.toContain("supersecret");
    expect(event.metadata.accessToken).toBe("[redacted]");
    expect(event.metadata.apiKey).toBe("[redacted]");
    expect((event.metadata.nested as Record<string, unknown>).cookie).toBe("[redacted]");
    expect(event.metadata.note).toBe("safe");
    expect(event.requestId).toBe("req_audit_1");
    expect(event.actorName).toBe("Ops");

    const entries = listLogOnlyAudit(200);
    expect(entries.length).toBeGreaterThan(before);
    expect(entries[0].id).toBe(event.id);
  });

  it("records an unauthenticated actor without inventing an identity", async () => {
    const event = await writeAudit({
      actor: null,
      action: "approval.decide",
      module: "Approvals",
      entityType: "approval",
      entityId: "apr_1",
      result: "blocked",
      detail: "Sign-in required.",
    });
    expect(event.actorId).toBe("anonymous");
    expect(event.actorRole).toBe("none");
    expect(event.actorName).toMatch(/Unauthenticated/i);
    expect(event.result).toBe("blocked");
  });

  it("persists through the backend audit endpoint when available", async () => {
    mocks.unavailable.mockReturnValue(false);
    mocks.backendRequest.mockResolvedValue({
      ok: true,
      data: { id: "aud_backend_1" },
      status: 201,
      latencyMs: 12,
      endpoint: "/api/audit-logs",
      requestId: "req_audit_2",
      attempts: 1,
    });
    const before = listLogOnlyAudit(200).length;
    const event = await writeAudit({
      actor: { id: "u1", name: "Admin", role: "admin" },
      action: "employee.update",
      module: "Employees",
      entityType: "employee",
      entityId: "emp_1",
      result: "success",
      detail: "Updated",
      metadata: { department: "Operations" },
      requestId: "req_audit_2",
    });

    expect(event.persistence).toBe("backend");
    expect(mocks.backendRequest).toHaveBeenCalledTimes(1);
    const [, options] = mocks.backendRequest.mock.calls[0];
    expect(options.method).toBe("POST");
    expect(options.requestId).toBe("req_audit_2");
    expect(listLogOnlyAudit(200).length).toBe(before);
  });

  it("falls back to log-only without throwing when the audit POST fails", async () => {
    mocks.unavailable.mockReturnValue(false);
    mocks.backendRequest.mockResolvedValue({
      ok: false,
      error: { code: "not_found", status: 404, message: "not found", retryable: false },
      status: 404,
      latencyMs: 5,
      endpoint: "/api/audit-logs",
      requestId: "req_audit_3",
      attempts: 1,
    });
    const event = await writeAudit({
      actor: { id: "u1", name: "Admin", role: "admin" },
      action: "workflow.run.retry",
      module: "Orchestration",
      entityType: "workflow_run",
      entityId: "run_1",
      result: "failed",
      detail: "Endpoint unavailable",
    });
    expect(event.persistence).toBe("log-only");
    expect(listLogOnlyAudit(200)[0].id).toBe(event.id);
  });
});
