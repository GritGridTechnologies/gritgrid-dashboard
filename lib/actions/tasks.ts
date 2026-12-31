"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { authorize } from "@/lib/auth/guards";
import { backendRequest } from "@/lib/backend/client";
import { ENDPOINTS } from "@/lib/backend/endpoints";
import { recordAuditAttempt } from "@/lib/audit/store";
import { backendFailureResult, dateOnlySchema, idSchema, validationError } from "@/lib/actions/schemas";
import type { FormState } from "@/lib/actions/types";

const taskUpdateSchema = z.object({
  taskId: idSchema,
  status: z.enum(["backlog", "todo", "in_progress", "review", "done"]),
  priority: z.enum(["low", "medium", "high", "urgent"]),
  assigneeId: z
    .string()
    .trim()
    .regex(/^emp_[A-Za-z0-9_]{1,40}$/, "Invalid assignee")
    .optional()
    .or(z.literal("")),
  dueDate: dateOnlySchema,
});

export async function updateTask(_prev: FormState, formData: FormData): Promise<FormState> {
  const entity = String(formData.get("taskId") ?? "").trim() || "unknown";

  const auth = await authorize("tasks:write");
  if (!auth.ok) {
    recordAuditAttempt({ actor: null, action: "task.update", module: "Tasks", entity, outcome: "blocked", detail: auth.result.message });
    return auth.result;
  }
  const actor = { id: auth.viewer.id, name: auth.viewer.name, role: auth.viewer.role };

  const parsed = taskUpdateSchema.safeParse({
    taskId: String(formData.get("taskId") ?? "").trim(),
    status: String(formData.get("status") ?? ""),
    priority: String(formData.get("priority") ?? ""),
    assigneeId: String(formData.get("assigneeId") ?? "").trim(),
    dueDate: String(formData.get("dueDate") ?? "").trim(),
  });
  if (!parsed.success) {
    recordAuditAttempt({
      actor,
      action: "task.update",
      module: "Tasks",
      entity,
      outcome: "failed",
      detail: "Task update rejected by server-side validation.",
    });
    return validationError(parsed.error);
  }

  const { taskId, status, priority, assigneeId, dueDate } = parsed.data;
  const res = await backendRequest(`${ENDPOINTS.tasks}/${encodeURIComponent(taskId)}`, {
    method: "PATCH",
    body: { status, priority, assigneeId: assigneeId || null, dueDate },
  });

  if (!res.ok) {
    const result = backendFailureResult(res);
    recordAuditAttempt({
      actor,
      action: "task.update",
      module: "Tasks",
      entity: taskId,
      outcome: !result.ok && result.code === "not_configured" ? "blocked" : "failed",
      detail: result.message,
      metadata: { status, priority, dueDate },
    });
    return result;
  }

  const audit = recordAuditAttempt({
    actor,
    action: "task.update",
    module: "Tasks",
    entity: taskId,
    outcome: "completed",
    detail: "Task updated through the backend.",
    metadata: { status, priority, dueDate, assigneeId: assigneeId || null },
  });
  revalidatePath("/tasks");
  return { ok: true, data: { auditId: audit.id }, message: "Task updated." };
}
