"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { authorize } from "@/lib/auth/guards";
import { backendRequest } from "@/lib/backend/client";
import { ENDPOINTS } from "@/lib/backend/endpoints";
import { recordAuditAttempt } from "@/lib/audit/store";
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
  const entity = String(formData.get("inquiryId") ?? "").trim() || "unknown";

  const auth = await authorize("inquiries:write");
  if (!auth.ok) {
    recordAuditAttempt({ actor: null, action: "inquiry.update", module: "Inquiries", entity, outcome: "blocked", detail: auth.result.message });
    return auth.result;
  }
  const actor = { id: auth.viewer.id, name: auth.viewer.name, role: auth.viewer.role };

  const parsed = inquiryUpdateSchema.safeParse({
    inquiryId: String(formData.get("inquiryId") ?? "").trim(),
    status: String(formData.get("status") ?? ""),
    assigneeId: String(formData.get("assigneeId") ?? "").trim(),
    note: String(formData.get("note") ?? "").trim(),
  });
  if (!parsed.success) {
    recordAuditAttempt({
      actor,
      action: "inquiry.update",
      module: "Inquiries",
      entity,
      outcome: "failed",
      detail: "Update rejected by server-side validation.",
    });
    return validationError(parsed.error);
  }

  const { inquiryId, status, assigneeId, note } = parsed.data;
  const res = await backendRequest(`${ENDPOINTS.inquiries}/${encodeURIComponent(inquiryId)}`, {
    method: "PATCH",
    body: {
      status,
      assigneeId: assigneeId || null,
      note: note || undefined,
    },
  });

  if (!res.ok) {
    const result = backendFailureResult(res);
    recordAuditAttempt({
      actor,
      action: "inquiry.update",
      module: "Inquiries",
      entity: inquiryId,
      outcome: !result.ok && result.code === "not_configured" ? "blocked" : "failed",
      detail: result.message,
      metadata: { status, assigneeId: assigneeId || null, noteAdded: Boolean(note) },
    });
    return result;
  }

  const audit = recordAuditAttempt({
    actor,
    action: "inquiry.update",
    module: "Inquiries",
    entity: inquiryId,
    outcome: "completed",
    detail: "Inquiry updated through the backend.",
    metadata: { status, assigneeId: assigneeId || null, noteAdded: Boolean(note) },
  });
  revalidatePath("/inquiries");
  revalidatePath(`/inquiries/${inquiryId}`);
  return { ok: true, data: { auditId: audit.id }, message: "Inquiry updated." };
}
