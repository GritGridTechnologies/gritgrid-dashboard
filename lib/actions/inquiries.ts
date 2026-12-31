"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { actionError, actorOf, authorize } from "@/lib/auth/guards";
import { can } from "@/lib/auth/permissions";
import { backendRequest } from "@/lib/backend/client";
import { ENDPOINTS } from "@/lib/backend/endpoints";
import { writeAudit } from "@/lib/audit/store";
import { backendFailureResult, idSchema, validationError } from "@/lib/actions/schemas";
import type { FormState } from "@/lib/actions/types";

const inquiryUpdateSchema = z
  .object({
    inquiryId: idSchema,
    status: z.enum(["new", "in_progress", "waiting", "resolved", "closed"]),
    assigneeId: z
      .string()
      .trim()
      .regex(/^emp_[A-Za-z0-9_]{1,40}$/, "Invalid assignee")
      .optional()
      .or(z.literal("")),
    note: z.string().trim().max(2000, "Note must be 2000 characters or fewer").optional().or(z.literal("")),
  })
  .superRefine((value, ctx) => {
    if (value.status === "waiting" && !value.note) {
      ctx.addIssue({ code: "custom", path: ["note"], message: "Add a note explaining what is being waited on." });
    }
  });

export async function updateInquiry(_prev: FormState, formData: FormData): Promise<FormState> {
  const requestId = crypto.randomUUID();
  const entity = String(formData.get("inquiryId") ?? "").trim() || "unknown";

  const auth = await authorize("inquiries:manage");
  if (!auth.ok) {
    await writeAudit({
      actor: null,
      action: "inquiry.update",
      module: "Inquiries",
      entityType: "inquiry",
      entityId: entity,
      result: "blocked",
      detail: auth.result.message,
      requestId,
    });
    return auth.result;
  }
  const actor = actorOf(auth.viewer);

  const parsed = inquiryUpdateSchema.safeParse({
    inquiryId: String(formData.get("inquiryId") ?? "").trim(),
    status: String(formData.get("status") ?? ""),
    assigneeId: String(formData.get("assigneeId") ?? "").trim(),
    note: String(formData.get("note") ?? "").trim(),
  });
  if (!parsed.success) {
    await writeAudit({
      actor,
      action: "inquiry.update",
      module: "Inquiries",
      entityType: "inquiry",
      entityId: entity,
      result: "failed",
      detail: "Update rejected by server-side validation.",
      requestId,
    });
    return validationError(parsed.error);
  }

  const { inquiryId, status, assigneeId, note } = parsed.data;
  if (assigneeId && !can(auth.viewer.role, "inquiries:assign")) {
    const denied = actionError("forbidden", "Your role does not include \"Assign inquiries\".");
    await writeAudit({
      actor,
      action: "inquiry.assign",
      module: "Inquiries",
      entityType: "inquiry",
      entityId: inquiryId,
      result: "denied",
      detail: denied.message,
      metadata: { assigneeId },
      requestId,
    });
    return denied;
  }

  const res = await backendRequest(`${ENDPOINTS.inquiries}/${encodeURIComponent(inquiryId)}`, {
    method: "PATCH",
    body: {
      status,
      assigneeId: assigneeId || null,
      note: note || undefined,
    },
    requestId,
    idempotencyKey: requestId,
    retries: 0,
  });

  if (!res.ok) {
    const result = backendFailureResult(res);
    await writeAudit({
      actor,
      action: "inquiry.update",
      module: "Inquiries",
      entityType: "inquiry",
      entityId: inquiryId,
      result: res.error.code === "not_configured" || res.error.code === "not_found" || res.error.code === "not_implemented" ? "blocked" : "failed",
      detail: !result.ok ? result.message : "Backend rejected the inquiry update.",
      metadata: { status, assigneeId: assigneeId || null, noteAdded: Boolean(note), backendCode: res.error.code },
      requestId,
    });
    return result;
  }

  const audit = await writeAudit({
    actor,
    action: "inquiry.update",
    module: "Inquiries",
    entityType: "inquiry",
    entityId: inquiryId,
    result: "success",
    detail: "Inquiry updated through the backend.",
    metadata: { status, assigneeId: assigneeId || null, noteAdded: Boolean(note) },
    requestId,
  });
  revalidatePath("/inquiries");
  revalidatePath(`/inquiries/${inquiryId}`);
  return { ok: true, data: { auditId: audit.id, auditPersisted: audit.persistence === "backend" }, message: "Inquiry updated." };
}
