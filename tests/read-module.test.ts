import { beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  backendRequest: vi.fn(),
}));

vi.mock("@/lib/auth/session", () => ({ getSession: mocks.getSession }));
vi.mock("@/lib/backend/client", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/backend/client")>();
  return { ...actual, backendRequest: mocks.backendRequest };
});

import { readModule } from "@/lib/services/read";
import { parseList, requiredId, requiredText } from "@/lib/contracts/common";

const recordSchema = z.object({ id: requiredId(), name: requiredText() });
const contract = (raw: unknown) => parseList(recordSchema, raw);
const fallback = () => [{ id: "sample_1", name: "Sample" }];

const AUTH_ADMIN = {
  status: "authenticated" as const,
  viewer: { id: "u1", name: "Admin", email: "admin@gritgrid.in", role: "admin" as const },
  checkedAt: new Date().toISOString(),
};
const AUTH_VIEWER = {
  status: "authenticated" as const,
  viewer: { id: "u2", name: "Viewer", email: "viewer@gritgrid.in", role: "viewer" as const },
  checkedAt: new Date().toISOString(),
};
const UNAUTH = {
  status: "unauthenticated" as const,
  code: "auth_unavailable" as const,
  reason: "Session verification (GET /auth/me) is not available on the backend yet.",
  checkedAt: new Date().toISOString(),
};

const BASE_OPTS = {
  endpoint: "/api/employees",
  capability: "employees:view" as const,
  contract,
  fallback,
  schemaNote: "array of employee records",
};

function ok(data: unknown) {
  return { ok: true as const, data, status: 200, latencyMs: 5, endpoint: "/api/employees", requestId: "req_1", attempts: 1 };
}
function fail(code: string, status: number | null) {
  return {
    ok: false as const,
    error: { code, status, message: `failure ${code}`, retryable: false },
    status,
    latencyMs: 5,
    endpoint: "/api/employees",
    requestId: "req_2",
    attempts: 1,
  };
}

beforeEach(() => {
  mocks.getSession.mockReset();
  mocks.backendRequest.mockReset();
});

describe("readModule provenance pipeline", () => {
  it("returns validated live data for an authenticated, permitted reader", async () => {
    mocks.getSession.mockResolvedValue(AUTH_ADMIN);
    mocks.backendRequest.mockResolvedValue(ok([{ id: "emp_1", name: "Asha" }]));
    const result = await readModule({ ...BASE_OPTS });
    expect(result.state).toBe("live");
    expect(result.source).toBe("live");
    expect(result.isSample).toBe(false);
    expect(result.data).toEqual([{ id: "emp_1", name: "Asha" }]);
    expect(result.endpoint).toBe("/api/employees");
    expect(result.checkedAt).toBeTruthy();
  });

  it("falls back to labelled preview data when the endpoint is not connected (404)", async () => {
    mocks.getSession.mockResolvedValue(AUTH_ADMIN);
    mocks.backendRequest.mockResolvedValue(fail("not_found", 404));
    const result = await readModule({ ...BASE_OPTS, capability: "employees:view" });
    expect(result.state).toBe("not_connected");
    expect(result.source).toBe("preview");
    expect(result.isSample).toBe(true);
    expect(result.data).toEqual(fallback());
    expect(result.reason).toMatch(/not available/i);
    expect(result.status).toBe(404);
  });

  it("reports backend error state and preview data when the contract is malformed", async () => {
    mocks.getSession.mockResolvedValue(AUTH_ADMIN);
    mocks.backendRequest.mockResolvedValue(ok([{ nonsense: true }]));
    const result = await readModule({ ...BASE_OPTS });
    expect(result.state).toBe("error");
    expect(result.source).toBe("preview");
    expect(result.isSample).toBe(true);
    expect(result.reason).toMatch(/contract/i);
  });

  it("warns about dropped records on partial live data", async () => {
    mocks.getSession.mockResolvedValue(AUTH_ADMIN);
    mocks.backendRequest.mockResolvedValue(ok([{ id: "emp_1", name: "Asha" }, { id: "", name: "" }]));
    const result = await readModule({ ...BASE_OPTS });
    expect(result.state).toBe("live");
    expect(result.data).toHaveLength(1);
    expect(result.warning).toMatch(/1 record/);
  });

  it("fails closed for authenticated users without the read capability (no backend call)", async () => {
    mocks.getSession.mockResolvedValue(AUTH_VIEWER);
    mocks.backendRequest.mockResolvedValue(ok([{ id: "emp_1", name: "Asha" }]));
    const result = await readModule({ ...BASE_OPTS, capability: "settings:manage" });
    expect(result.state).toBe("forbidden");
    expect(result.source).toBe("preview");
    expect(result.isSample).toBe(true);
    expect(result.reason).toMatch(/does not include/i);
    expect(mocks.backendRequest).not.toHaveBeenCalled();
  });

  it("never surfaces live data to an unauthenticated caller", async () => {
    mocks.getSession.mockResolvedValue(UNAUTH);
    mocks.backendRequest.mockResolvedValue(ok([{ id: "emp_1", name: "Real Person" }]));
    const result = await readModule({ ...BASE_OPTS });
    expect(result.state).toBe("unauthenticated");
    expect(result.source).toBe("preview");
    expect(result.isSample).toBe(true);
    expect(result.data).toEqual(fallback());
    expect(JSON.stringify(result.data)).not.toContain("Real Person");
  });

  it("maps 401/403 backend responses to unauthenticated/forbidden states", async () => {
    mocks.getSession.mockResolvedValue(AUTH_ADMIN);
    mocks.backendRequest.mockResolvedValueOnce(fail("unauthorized", 401));
    const unauth = await readModule({ ...BASE_OPTS });
    expect(unauth.state).toBe("unauthenticated");

    mocks.backendRequest.mockResolvedValueOnce(fail("forbidden", 403));
    const forbidden = await readModule({ ...BASE_OPTS });
    expect(forbidden.state).toBe("forbidden");

    mocks.backendRequest.mockResolvedValueOnce(fail("timeout", null));
    const error = await readModule({ ...BASE_OPTS });
    expect(error.state).toBe("error");
    expect(error.source).toBe("preview");
  });
});
