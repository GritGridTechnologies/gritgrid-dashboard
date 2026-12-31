"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { actorOf, authorize } from "@/lib/auth/guards";
import { backendRequest } from "@/lib/backend/client";
import { ENDPOINTS } from "@/lib/backend/endpoints";
import { writeAudit } from "@/lib/audit/store";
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
  const requestId = crypto.randomUUID();
  const entity = String(formData.get("runId") ?? "").trim() || "unknown";
  const actionLabel = String(formData.get("action") ?? "");

  const auth = await authorize("orchestration:manage");
  if (!auth.ok) {
    await writeAudit({
      actor: null,
      action: "workflow.run.control",
      module: "Orchestration",
      entityType: "workflow_run",
      entityId: entity,
      result: "blocked",
      detail: auth.result.message,
      metadata: { requestedAction: actionLabel },
      requestId,
    });
    return auth.result;
  }
  const actor = actorOf(auth.viewer);

  const parsed = runActionSchema.safeParse({
    runId: String(formData.get("runId") ?? "").trim(),
    action: actionLabel,
    confirmed: String(formData.get("confirmed") ?? ""),
  });
  if (!parsed.success) {
    await writeAudit({
      actor,
      action: "workflow.run.control",
      module: "Orchestration",
      entityType: "workflow_run",
      entityId: entity,
      result: "failed",
      detail: "Workflow operation rejected by server-side validation.",
      metadata: { requestedAction: actionLabel },
      requestId,
    });
    return validationError(parsed.error);
  }

  const { runId, action } = parsed.data;
  const res = await backendRequest(`${ENDPOINTS.orchestrationRuns}/${encodeURIComponent(runId)}/${action}`, {
    method: "POST",
    body: {},
    requestId,
    idempotencyKey: requestId,
    retries: 0,
  });

  if (!res.ok) {
    const result = backendFailureResult(res);
    await writeAudit({
      actor,
      action: `workflow.run.${action}`,
      module: "Orchestration",
      entityType: "workflow_run",
      entityId: runId,
      result: res.error.code === "not_configured" || res.error.code === "not_found" || res.error.code === "not_implemented" ? "blocked" : "failed",
      detail: !result.ok ? result.message : "Backend rejected the workflow operation.",
      metadata: { requestedAction: action, backendCode: res.error.code },
      requestId,
    });
    return result;
  }

  const audit = await writeAudit({
    actor,
    action: `workflow.run.${action}`,
    module: "Orchestration",
    entityType: "workflow_run",
    entityId: runId,
    result: "success",
    detail: action === "retry" ? "Retry requested for workflow run." : "Cancellation requested for workflow run.",
    metadata: { requestedAction: action },
    requestId,
  });
  revalidatePath("/orchestration");
  return {
    ok: true,
    data: { auditId: audit.id, auditPersisted: audit.persistence === "backend" },
    message: action === "retry" ? "Retry requested." : "Cancellation requested.",
  };
}
