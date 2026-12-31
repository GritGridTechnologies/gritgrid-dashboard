"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { actorOf, authorize } from "@/lib/auth/guards";
import { backendRequest } from "@/lib/backend/client";
import { ENDPOINTS } from "@/lib/backend/endpoints";
import { writeAudit } from "@/lib/audit/store";
import { backendFailureResult, emailSchema, validationError } from "@/lib/actions/schemas";
import type { FormState } from "@/lib/actions/types";

const checkbox = z.preprocess((v) => v === "on" || v === "true", z.boolean());

const companySchema = z.object({
  legalName: z.string().trim().min(2).max(120),
  displayName: z.string().trim().min(2).max(80),
  domain: z.string().trim().min(3).max(120).regex(/^[a-z0-9.-]+\.[a-z]{2,}$/i, "Enter a valid domain"),
  timezone: z.string().trim().min(2).max(64),
  currency: z.enum(["INR", "USD", "EUR", "GBP", "AED", "SGD"]),
  supportEmail: emailSchema,
  phone: z.string().trim().min(7).max(24),
  address: z.string().trim().min(5).max(200),
});

const notificationsSchema = z.object({
  approvalRequests: checkbox,
  workflowFailures: checkbox,
  inquiryAssignment: checkbox,
  attendanceAnomalies: checkbox,
  weeklyDigest: checkbox,
  digestRecipients: z.string().trim().min(3).max(400),
});

const securitySchema = z.object({
  sessionTimeoutMinutes: z.coerce.number().int().min(5).max(480),
  requireMfa: checkbox,
  ipAllowlistEnabled: checkbox,
  auditRetentionDays: z.coerce.number().int().min(30).max(3650),
});

export async function updateSettings(_prev: FormState, formData: FormData): Promise<FormState> {
  const requestId = crypto.randomUUID();
  const section = String(formData.get("section") ?? "");

  const auth = await authorize("settings:manage");
  if (!auth.ok) {
    await writeAudit({
      actor: null,
      action: "settings.update",
      module: "Settings",
      entityType: "settings_section",
      entityId: section || "unknown",
      result: "blocked",
      detail: auth.result.message,
      requestId,
    });
    return auth.result;
  }
  const actor = actorOf(auth.viewer);

  let values: Record<string, unknown>;
  if (section === "company") {
    const parsed = companySchema.safeParse(Object.fromEntries(formData));
    if (!parsed.success) return validationError(parsed.error);
    values = parsed.data;
  } else if (section === "notifications") {
    const parsed = notificationsSchema.safeParse(Object.fromEntries(formData));
    if (!parsed.success) return validationError(parsed.error);
    values = parsed.data;
  } else if (section === "security") {
    const parsed = securitySchema.safeParse(Object.fromEntries(formData));
    if (!parsed.success) return validationError(parsed.error);
    values = parsed.data;
  } else {
    return validationError(z.enum(["company", "notifications", "security"]).safeParse(section).error as z.ZodError);
  }

  const res = await backendRequest(ENDPOINTS.settings, {
    method: "PATCH",
    body: { section, values },
    requestId,
    idempotencyKey: requestId,
    retries: 0,
  });

  if (!res.ok) {
    const result = backendFailureResult(res);
    await writeAudit({
      actor,
      action: `settings.${section}.update`,
      module: "Settings",
      entityType: "settings_section",
      entityId: section,
      result: res.error.code === "not_configured" || res.error.code === "not_found" || res.error.code === "not_implemented" ? "blocked" : "failed",
      detail: !result.ok ? result.message : "Backend rejected the settings change.",
      metadata: { section, backendCode: res.error.code },
      requestId,
    });
    return result;
  }

  const audit = await writeAudit({
    actor,
    action: `settings.${section}.update`,
    module: "Settings",
    entityType: "settings_section",
    entityId: section,
    result: "success",
    detail: `Settings section "${section}" updated.`,
    metadata: { section, changedKeys: Object.keys(values) },
    requestId,
  });
  revalidatePath("/settings");
  return {
    ok: true,
    data: { auditId: audit.id, auditPersisted: audit.persistence === "backend" },
    message: "Settings saved.",
  };
}
