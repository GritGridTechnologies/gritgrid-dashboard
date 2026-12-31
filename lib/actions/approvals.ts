"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { actorOf, authorize } from "@/lib/auth/guards";
import { backendRequest } from "@/lib/backend/client";
import { ENDPOINTS } from "@/lib/backend/endpoints";
import { writeAudit } from "@/lib/audit/store";
import { backendFailureResult, idSchema, validationError } from "@/lib/actions/schemas";
import type { FormState } from "@/lib/actions/types";

const decisionSchema = z
  .object({
    approvalId: idSchema,
    decision: z.enum(["approve", "reject"]),
    reason: z.string().trim().max(500).optional().or(z.literal("")),
    confirmed: z.literal("true", "Explicit confirmation is required before recording a decision"),
  })
  .superRefine((value, ctx) => {
    if (value.decision === "reject" && (!value.reason || value.reason.trim().length < 4)) {
      ctx.addIssue({ code: "custom", path: ["reason"], message: "A reason is required when rejecting an approval." });
    }
  });

export async function decideApproval(_prev: FormState, formData: FormData): Promise<FormState> {
  const requestId = crypto.randomUUID();
  const entity = String(formData.get("approvalId") ?? "").trim() || "unknown";

  const auth = await authorize("approvals:decide");
  if (!auth.ok) {
    await writeAudit({
      actor: null,
      action: "approval.decide",
      module: "Approvals",
      entityType: "approval",
      entityId: entity,
      result: "blocked",
      detail: auth.result.message,
      requestId,
    });
    return auth.result;
  }
  const actor = actorOf(auth.viewer);

  const parsed = decisionSchema.safeParse({
    approvalId: String(formData.get("approvalId") ?? "").trim(),
    decision: String(formData.get("decision") ?? ""),
    reason: String(formData.get("reason") ?? "").trim(),
    confirmed: String(formData.get("confirmed") ?? ""),
  });

  if (!parsed.success) {
    await writeAudit({
      actor,
      action: "approval.decide",
      module: "Approvals",
      entityType: "approval",
      entityId: entity,
      result: "failed",
      detail: "Decision rejected by server-side validation.",
      requestId,
    });
    return validationError(parsed.error);
  }

  const { approvalId, decision, reason } = parsed.data;
  const res = await backendRequest(`${ENDPOINTS.approvals}/${encodeURIComponent(approvalId)}/decision`, {
    method: "POST",
    body: { decision, reason: reason || undefined },
    requestId,
    idempotencyKey: requestId,
    retries: 0,
  });

  if (!res.ok) {
    const result = backendFailureResult(res);
    await writeAudit({
      actor,
      action: `approval.${decision}`,
      module: "Approvals",
      entityType: "approval",
      entityId: approvalId,
      result: res.error.code === "not_configured" || res.error.code === "not_found" || res.error.code === "not_implemented" ? "blocked" : "failed",
      detail: !result.ok ? result.message : "Backend rejected the decision.",
      metadata: { decision, reason: reason || null, backendCode: res.error.code },
      requestId,
    });
    return result;
  }

  const audit = await writeAudit({
    actor,
    action: `approval.${decision}`,
    module: "Approvals",
    entityType: "approval",
    entityId: approvalId,
    result: "success",
    detail: decision === "approve" ? "Approval recorded as approved." : "Approval recorded as rejected.",
    metadata: { decision, reason: reason || null },
    requestId,
  });
  revalidatePath("/approvals");
  return {
    ok: true,
    data: { auditId: audit.id, auditPersisted: audit.persistence === "backend" },
    message: decision === "approve" ? "Approval recorded as approved." : "Approval recorded as rejected.",
  };
}
