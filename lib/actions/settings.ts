"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { authorize } from "@/lib/auth/guards";
import { backendRequest } from "@/lib/backend/client";
import { ENDPOINTS } from "@/lib/backend/endpoints";
import { recordAuditAttempt } from "@/lib/audit/store";
import { backendFailureResult, emailSchema, validationError } from "@/lib/actions/schemas";
import { redactValue } from "@/lib/security/redact";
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
  const section = String(formData.get("section") ?? "");

  const auth = await authorize("settings:write");
  if (!auth.ok) {
    recordAuditAttempt({ actor: null, action: "settings.update", module: "Settings", entity: section || "unknown", outcome: "blocked", detail: auth.result.message });
    return auth.result;
  }
  const actor = { id: auth.viewer.id, name: auth.viewer.name, role: auth.viewer.role };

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
  });

  if (!res.ok) {
    const result = backendFailureResult(res);
    recordAuditAttempt({
      actor,
      action: `settings.${section}.update`,
      module: "Settings",
      entity: section,
      outcome: !result.ok && result.code === "not_configured" ? "blocked" : "failed",
      detail: result.message,
      metadata: { section },
    });
    return result;
  }

  const audit = recordAuditAttempt({
    actor,
    action: `settings.${section}.update`,
    module: "Settings",
    entity: section,
    outcome: "completed",
    detail: `Settings section "${section}" updated.`,
    metadata: redactValue({ section, changedKeys: Object.keys(values) }) as Record<string, unknown>,
  });
  revalidatePath("/settings");
  return { ok: true, data: { auditId: audit.id }, message: "Settings saved." };
}
