import { describe, expect, it } from "vitest";
import { can, canAny, capabilitiesFor, isRole, type Capability, type Role } from "@/lib/auth/permissions";
import { safeRedirectPath } from "@/lib/auth/redirect";
import { aggregateProvenance, PROVENANCE_LABEL, stateFromFailureCode } from "@/lib/services/provenance";

const ALL_CAPABILITIES: Capability[] = [
  "dashboard:view",
  "employees:view",
  "employees:manage",
  "attendance:view",
  "inquiries:view",
  "inquiries:manage",
  "inquiries:assign",
  "projects:view",
  "projects:manage",
  "tasks:view",
  "tasks:manage",
  "orchestration:view",
  "orchestration:manage",
  "agents:view",
  "agents:manage",
  "whatsapp:view",
  "whatsapp:send",
  "whatsapp:templates:manage",
  "approvals:view",
  "approvals:decide",
  "audit:view",
  "integrations:view",
  "integrations:manage",
  "system:health:view",
  "settings:manage",
  "notifications:view",
];

describe("RBAC fail-closed model", () => {
  it("grants admin every capability and operations no admin-only ones", () => {
    for (const capability of ALL_CAPABILITIES) {
      expect(can("admin", capability)).toBe(true);
    }
    expect(can("operations", "whatsapp:send")).toBe(true);
    expect(can("operations", "approvals:decide")).toBe(true);
    expect(can("operations", "audit:view")).toBe(true);
    expect(can("operations", "settings:manage")).toBe(false);
    expect(can("operations", "employees:manage")).toBe(false);
    expect(can("operations", "integrations:manage")).toBe(false);
    expect(can("operations", "agents:manage")).toBe(false);
  });

  it("gives viewers read-only access and never audit access", () => {
    expect(can("viewer", "dashboard:view")).toBe(true);
    expect(can("viewer", "employees:view")).toBe(true);
    expect(can("viewer", "whatsapp:view")).toBe(true);
    for (const capability of ALL_CAPABILITIES.filter((c) => /:(manage|send|decide|assign|templates:manage)$/.test(c))) {
      expect(can("viewer", capability)).toBe(false);
    }
    expect(can("viewer", "audit:view")).toBe(false);
  });

  it("fails closed for unknown roles and capabilities", () => {
    expect(can("superuser" as Role, "dashboard:view")).toBe(false);
    expect(can("admin", "unknown:capability" as Capability)).toBe(false);
    expect(canAny("viewer", ["settings:manage", "whatsapp:send"])).toBe(false);
    expect(isRole("admin")).toBe(true);
    expect(isRole("root")).toBe(false);
    expect(capabilitiesFor("admin")).toHaveLength(ALL_CAPABILITIES.length);
  });
});

describe("safe redirect handling", () => {
  it("allows same-origin paths only", () => {
    expect(safeRedirectPath("/employees?status=active")).toBe("/employees?status=active");
    expect(safeRedirectPath("/")).toBe("/");
  });

  it("rejects open-redirect and protocol-relative values", () => {
    expect(safeRedirectPath("https://evil.example")).toBe("/");
    expect(safeRedirectPath("//evil.example/path")).toBe("/");
    expect(safeRedirectPath("/\\evil.example")).toBe("/");
    expect(safeRedirectPath("javascript:alert(1)")).toBe("/");
    expect(safeRedirectPath("employees")).toBe("/");
    expect(safeRedirectPath(undefined, "/overview")).toBe("/overview");
    expect(safeRedirectPath("/ok\nSet-Cookie: x", "/safe")).toBe("/safe");
  });
});

describe("provenance mapping", () => {
  it("maps backend failure codes to truthful UI states", () => {
    expect(stateFromFailureCode("not_found")).toBe("not_connected");
    expect(stateFromFailureCode("not_found", "not_found")).toBe("not_found");
    expect(stateFromFailureCode("not_implemented")).toBe("not_connected");
    expect(stateFromFailureCode("not_configured")).toBe("not_connected");
    expect(stateFromFailureCode("unauthorized")).toBe("unauthenticated");
    expect(stateFromFailureCode("forbidden")).toBe("forbidden");
    expect(stateFromFailureCode("timeout")).toBe("error");
    expect(stateFromFailureCode("invalid_response")).toBe("error");
    expect(stateFromFailureCode("unavailable")).toBe("error");
  });

  it("aggregates states preferring the most blocking state", () => {
    expect(aggregateProvenance(["live", "live"])).toBe("live");
    expect(aggregateProvenance(["live", "not_connected"])).toBe("not_connected");
    expect(aggregateProvenance(["not_connected", "error"])).toBe("error");
    expect(aggregateProvenance(["error", "forbidden"])).toBe("forbidden");
    expect(aggregateProvenance(["forbidden", "unauthenticated"])).toBe("forbidden");
    expect(aggregateProvenance([])).toBe("preview");
  });

  it("labels every state without claiming live data", () => {
    expect(PROVENANCE_LABEL.live).toBe("Live");
    expect(PROVENANCE_LABEL.not_connected).toBe("Not connected");
    expect(PROVENANCE_LABEL.unauthenticated).toBe("Sign-in required");
    expect(PROVENANCE_LABEL.forbidden).toBe("Locked");
    expect(PROVENANCE_LABEL.error).toBe("Backend error");
  });
});
