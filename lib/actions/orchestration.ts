"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { authorize } from "@/lib/auth/guards";
import { backendRequest } from "@/lib/backend/client";
import { ENDPOINTS } from "@/lib/backend/endpoints";
import { recordAuditAttempt } from "@/lib/audit/store";
import { backendFailureResult, idSchema, validationError } from "@/lib/actions/schemas";
import type { FormState } from "@/lib/actions/types";

const runActionSchema = z.object({
  runId: idSchema,
  action: z.enum(["retry", "cancel"]),
  confirmed: z.literal("true", "Explicit confirmation is required for workflow operations"),
});

/**
 * Retry or cancel a Techie workflow run. Only succeeds when the existing
 * authenticated backend exposes POST /api/orchestration/runs/{id}/{retry|cancel}.
 */
export async function runWorkflowAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const entity = String(formData.get("runId") ?? "").trim() || "unknown";
  const actionLabel = String(formData.get("action") ?? "");

  const auth = await authorize("orchestration:operate");
  if (!auth.ok) {
    recordAuditAttempt({
      actor: null,
      action: "workflow.run.control",
      module: "Orchestration",
      entity,
      outcome: "blocked",
      detail: auth.result.message,
      metadata: { requestedAction: actionLabel },
    });
    return auth.result;
  }
  const actor = { id: auth.viewer.id, name: auth.viewer.name, role: auth.viewer.role };

  const parsed = runActionSchema.safeParse({
    runId: String(formData.get("runId") ?? "").trim(),
    action: actionLabel,
    confirmed: String(formData.get("confirmed") ?? ""),
  });
  if (!parsed.success) {
    recordAuditAttempt({
      actor,
      action: "workflow.run.control",
      module: "Orchestration",
      entity,
      outcome: "failed",
      detail: "Workflow operation rejected by server-side validation.",
      metadata: { requestedAction: actionLabel },
    });
    return validationError(parsed.error);
  }

  const { runId, action } = parsed.data;
  const res = await backendRequest(`${ENDPOINTS.orchestrationRuns}/${encodeURIComponent(runId)}/${action}`, {
    method: "POST",
    body: {},
  });

  if (!res.ok) {
    const result = backendFailureResult(res);
    recordAuditAttempt({
      actor,
      action: `workflow.run.${action}`,
      module: "Orchestration",
      entity: runId,
      outcome: !result.ok && result.code === "not_configured" ? "blocked" : "failed",
      detail: result.message,
      metadata: { requestedAction: action },
    });
    return result;
  }

  const audit = recordAuditAttempt({
    actor,
    action: `workflow.run.${action}`,
    module: "Orchestration",
    entity: runId,
    outcome: "completed",
    detail: action === "retry" ? "Retry requested for workflow run." : "Cancellation requested for workflow run.",
    metadata: { requestedAction: action },
  });
  revalidatePath("/orchestration");
  return {
    ok: true,
    data: { auditId: audit.id },
    message: action === "retry" ? "Retry requested." : "Cancellation requested.",
  };
}
