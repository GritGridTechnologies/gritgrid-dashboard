"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { authorize } from "@/lib/auth/guards";
import { backendRequest } from "@/lib/backend/client";
import { ENDPOINTS } from "@/lib/backend/endpoints";
import { recordAuditAttempt } from "@/lib/audit/store";
import { backendFailureResult, emailSchema, phoneSchema, validationError } from "@/lib/actions/schemas";
import type { FormState } from "@/lib/actions/types";

const employeeSchema = z.object({
  id: z
    .string()
    .trim()
    .regex(/^emp_[A-Za-z0-9_]{1,40}$/, "Invalid employee identifier")
    .optional()
    .or(z.literal("")),
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  email: emailSchema,
  phone: phoneSchema,
  role: z.string().trim().min(2, "Role is required").max(80),
  department: z.string().trim().min(2, "Department is required").max(60),
  status: z.enum(["active", "on_leave", "probation", "inactive"]),
  employmentType: z.enum(["full_time", "part_time", "contract", "intern"]),
  location: z.string().trim().min(2, "Location is required").max(80),
});

export async function saveEmployee(_prev: FormState, formData: FormData): Promise<FormState> {
  const entity = String(formData.get("id") ?? "").trim() || "new";

  const auth = await authorize("employees:write");
  if (!auth.ok) {
    recordAuditAttempt({
      actor: null,
      action: "employee.save",
      module: "Employees",
      entity,
      outcome: "blocked",
      detail: auth.result.message,
    });
    return auth.result;
  }
  const actor = { id: auth.viewer.id, name: auth.viewer.name, role: auth.viewer.role };

  const parsed = employeeSchema.safeParse({
    id: String(formData.get("id") ?? "").trim(),
    name: String(formData.get("name") ?? ""),
    email: String(formData.get("email") ?? ""),
    phone: String(formData.get("phone") ?? ""),
    role: String(formData.get("role") ?? ""),
    department: String(formData.get("department") ?? ""),
    status: String(formData.get("status") ?? ""),
    employmentType: String(formData.get("employmentType") ?? ""),
    location: String(formData.get("location") ?? ""),
  });
  if (!parsed.success) {
    recordAuditAttempt({
      actor,
      action: "employee.save",
      module: "Employees",
      entity,
      outcome: "failed",
      detail: "Rejected by server-side validation.",
    });
    return validationError(parsed.error);
  }

  const { id, ...fields } = parsed.data;
  const res = await backendRequest(id ? `${ENDPOINTS.employees}/${encodeURIComponent(id)}` : ENDPOINTS.employees, {
    method: id ? "PATCH" : "POST",
    body: fields,
  });

  if (!res.ok) {
    const result = backendFailureResult(res);
    recordAuditAttempt({
      actor,
      action: id ? "employee.update" : "employee.create",
      module: "Employees",
      entity: id || "new",
      outcome: !result.ok && result.code === "not_configured" ? "blocked" : "failed",
      detail: result.message,
      metadata: { fields: Object.keys(fields), department: fields.department, status: fields.status },
    });
    return result;
  }

  const audit = recordAuditAttempt({
    actor,
    action: id ? "employee.update" : "employee.create",
    module: "Employees",
    entity: id || "new",
    outcome: "completed",
    detail: id ? "Employee record updated through the backend." : "Employee record created through the backend.",
    metadata: { fields: Object.keys(fields), department: fields.department, status: fields.status },
  });
  revalidatePath("/employees");
  if (id) revalidatePath(`/employees/${id}`);
  return {
    ok: true,
    data: { auditId: audit.id },
    message: id ? "Employee record updated." : "Employee record created.",
  };
}
