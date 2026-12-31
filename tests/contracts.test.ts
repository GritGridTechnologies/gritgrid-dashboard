import { describe, expect, it } from "vitest";
import { requiredId, parseList, parseObject } from "@/lib/contracts/common";
import { companySettingsSchema, employeeSchema, waTemplateSchema } from "@/lib/contracts/modules";
import { sessionPayloadSchema } from "@/lib/contracts/common";
import { z } from "zod";

describe("parseList", () => {
  it("validates arrays and unwraps paginated envelopes", () => {
    const rows = [{ id: "emp_1", name: "Asha", department: "Operations" }];
    const direct = parseList(employeeSchema, rows);
    expect(direct.ok).toBe(true);
    if (direct.ok) expect(direct.data[0].name).toBe("Asha");

    const envelope = parseList(employeeSchema, { items: rows, page: 1, total: 1 });
    expect(envelope.ok).toBe(true);
    if (envelope.ok) expect(envelope.data).toHaveLength(1);

    const nested = parseList(employeeSchema, { data: { results: rows } });
    expect(nested.ok).toBe(true);
  });

  it("drops malformed records and reports the dropped count", () => {
    const result = parseList(employeeSchema, [
      { id: "emp_1", name: "Asha", department: "Operations" },
      { id: "", name: "Broken", department: "" },
      { name: "Missing id", department: "Sales" },
    ]);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data).toHaveLength(1);
      expect(result.dropped).toBe(2);
    }
  });

  it("fails gracefully when nothing matches the contract and never throws", () => {
    const none = parseList(employeeSchema, [{ nonsense: true }]);
    expect(none.ok).toBe(false);
    const notAList = parseList(employeeSchema, { message: "oops" });
    expect(notAList.ok).toBe(false);
    const empty = parseList(employeeSchema, []);
    expect(empty.ok).toBe(true);
    if (empty.ok) expect(empty.data).toEqual([]);
  });

  it("coerces ids, enum fallbacks and defaults leniently", () => {
    const parsed = employeeSchema.parse({ id: 42, name: "Rahul", department: "Sales", status: "unknown", email: null });
    expect(parsed.id).toBe("42");
    expect(parsed.status).toBe("active");
    expect(parsed.email).toBe("");
    expect(parsed.joinedAt).toBeTruthy();
  });
});

describe("parseObject", () => {
  it("validates settings and rejects partial shapes", () => {
    const valid = {
      company: { legalName: "GritGrid", displayName: "GritGrid", domain: "gritgrid.in" },
      notifications: { approvalRequests: "true" },
      security: { sessionTimeoutMinutes: "45" },
    };
    const parsed = parseObject(companySettingsSchema, valid);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.data.notifications.approvalRequests).toBe(true);
      expect(parsed.data.security.sessionTimeoutMinutes).toBe(45);
    }
    expect(parseObject(companySettingsSchema, { company: {} }).ok).toBe(false);
  });
});

describe("session and template contracts", () => {
  it("accepts both nested and flat session payloads", () => {
    const nested = sessionPayloadSchema.safeParse({
      user: { id: "u1", email: "ops@gritgrid.in", name: "Ops", role: "operations" },
    });
    expect(nested.success).toBe(true);
    const flat = sessionPayloadSchema.safeParse({ id: "u1", email: "ops@gritgrid.in", role: "viewer" });
    expect(flat.success).toBe(true);
    expect(sessionPayloadSchema.safeParse({ user: { role: "admin" } }).success).toBe(false);
  });

  it("validates template variables and status", () => {
    const parsed = waTemplateSchema.parse({
      id: "tpl_1",
      name: "order_update",
      status: "approved",
      category: "utility",
      body: "Your order {{1}} is ready",
      variables: ["order"],
    });
    expect(parsed.variables).toEqual(["order"]);
    const minimal = z.object({ id: requiredId() }).safeParse({ id: "abc" });
    expect(minimal.success).toBe(true);
  });
});
