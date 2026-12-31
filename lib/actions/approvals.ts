"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { authorize } from "@/lib/auth/guards";
import { backendRequest } from "@/lib/backend/client";
import { ENDPOINTS } from "@/lib/backend/endpoints";
import { recordAuditAttempt } from "@/lib/audit/store";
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
  const entity = String(formData.get("approvalId") ?? "").trim() || "unknown";

  const auth = await authorize("approvals:decide");
  if (!auth.ok) {
    recordAuditAttempt({
      actor: null,
      action: "approval.decide",
      module: "Approvals",
      entity,
      outcome: "blocked",
      detail: auth.result.message,
    });
    return auth.result;
  }
  const actor = { id: auth.viewer.id, name: auth.viewer.name, role: auth.viewer.role };

  const parsed = decisionSchema.safeParse({
    approvalId: String(formData.get("approvalId") ?? "").trim(),
    decision: String(formData.get("decision") ?? ""),
    reason: String(formData.get("reason") ?? "").trim(),
    confirmed: String(formData.get("confirmed") ?? ""),
  });

  if (!parsed.success) {
    recordAuditAttempt({
      actor,
      action: "approval.decide",
      module: "Approvals",
      entity,
      outcome: "failed",
      detail: "Decision rejected by server-side validation.",
    });
    return validationError(parsed.error);
  }

  const { approvalId, decision, reason } = parsed.data;
  const res = await backendRequest(`${ENDPOINTS.approvals}/${encodeURIComponent(approvalId)}/decision`, {
    method: "POST",
    body: { decision, reason: reason || undefined },
  });

  if (!res.ok) {
    const result = backendFailureResult(res);
    recordAuditAttempt({
      actor,
      action: `approval.${decision}`,
      module: "Approvals",
      entity: approvalId,
      outcome: !result.ok && result.code === "not_configured" ? "blocked" : "failed",
      detail: result.message,
      metadata: { decision, reason: reason || null },
    });
    return result;
  }

  const audit = recordAuditAttempt({
    actor,
    action: `approval.${decision}`,
    module: "Approvals",
    entity: approvalId,
    outcome: "completed",
    detail: decision === "approve" ? "Approval recorded as approved." : "Approval recorded as rejected.",
    metadata: { decision, reason: reason || null },
  });
  revalidatePath("/approvals");
  return {
    ok: true,
    data: { auditId: audit.id },
    message: decision === "approve" ? "Approval recorded as approved." : "Approval recorded as rejected.",
  };
}
