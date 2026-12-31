"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { actorOf, authorize } from "@/lib/auth/guards";
import { backendRequest } from "@/lib/backend/client";
import { ENDPOINTS } from "@/lib/backend/endpoints";
import { writeAudit } from "@/lib/audit/store";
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
  const requestId = crypto.randomUUID();
  const entity = String(formData.get("taskId") ?? "").trim() || "unknown";

  const auth = await authorize("tasks:manage");
  if (!auth.ok) {
    await writeAudit({
      actor: null,
      action: "task.update",
      module: "Tasks",
      entityType: "task",
      entityId: entity,
      result: "blocked",
      detail: auth.result.message,
      requestId,
    });
    return auth.result;
  }
  const actor = actorOf(auth.viewer);

  const parsed = taskUpdateSchema.safeParse({
    taskId: String(formData.get("taskId") ?? "").trim(),
    status: String(formData.get("status") ?? ""),
    priority: String(formData.get("priority") ?? ""),
    assigneeId: String(formData.get("assigneeId") ?? "").trim(),
    dueDate: String(formData.get("dueDate") ?? "").trim(),
  });
  if (!parsed.success) {
    await writeAudit({
      actor,
      action: "task.update",
      module: "Tasks",
      entityType: "task",
      entityId: entity,
      result: "failed",
      detail: "Task update rejected by server-side validation.",
      requestId,
    });
    return validationError(parsed.error);
  }

  const { taskId, status, priority, assigneeId, dueDate } = parsed.data;
  const res = await backendRequest(`${ENDPOINTS.tasks}/${encodeURIComponent(taskId)}`, {
    method: "PATCH",
    body: { status, priority, assigneeId: assigneeId || null, dueDate },
    requestId,
    idempotencyKey: requestId,
    retries: 0,
  });

  if (!res.ok) {
    const result = backendFailureResult(res);
    await writeAudit({
      actor,
      action: "task.update",
      module: "Tasks",
      entityType: "task",
      entityId: taskId,
      result: res.error.code === "not_configured" || res.error.code === "not_found" || res.error.code === "not_implemented" ? "blocked" : "failed",
      detail: !result.ok ? result.message : "Backend rejected the task update.",
      metadata: { status, priority, dueDate, backendCode: res.error.code },
      requestId,
    });
    return result;
  }

  const audit = await writeAudit({
    actor,
    action: "task.update",
    module: "Tasks",
    entityType: "task",
    entityId: taskId,
    result: "success",
    detail: "Task updated through the backend.",
    metadata: { status, priority, dueDate, assigneeId: assigneeId || null },
    requestId,
  });
  revalidatePath("/tasks");
  return { ok: true, data: { auditId: audit.id, auditPersisted: audit.persistence === "backend" }, message: "Task updated." };
}
