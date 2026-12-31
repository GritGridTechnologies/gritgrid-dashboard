"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { saveEmployee } from "@/lib/actions/employees";
import type { Employee } from "@/lib/domain/types";
import { ActionFeedback } from "@/components/actions/action-feedback";
import { PermissionDenied } from "@/components/ui/states";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/form";

export function EmployeeForm({
  employee,
  departments,
  canManage,
  permissionMessage,
  onCancel,
  onSaved,
}: {
  employee?: Employee;
  departments: string[];
  canManage: boolean;
  permissionMessage: string;
  onCancel: () => void;
  onSaved?: () => void;
}) {
  const [state, formAction, pending] = useActionState(saveEmployee, null);
  const router = useRouter();

  useEffect(() => {
    if (state?.ok) {
      router.refresh();
      onSaved?.();
    }
  }, [state, router, onSaved]);

  const errors = state && !state.ok ? state.fieldErrors ?? {} : {};
  const deptOptions = employee && !departments.includes(employee.department)
    ? [...departments, employee.department]
    : departments;

  return (
    <form action={formAction} className="space-y-5">
      {!canManage ? (
        <PermissionDenied title="Employee changes are locked" description={permissionMessage} />
      ) : (
        <p className="rounded-lg border border-line bg-surface-2 px-3.5 py-2.5 text-xs leading-relaxed text-muted">
          Changes are validated on the server and submitted to the authenticated backend employee API. Nothing is saved locally.
        </p>
      )}

      {employee ? <input type="hidden" name="id" value={employee.id} /> : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name" htmlFor="emp-name" required error={errors.name} className="sm:col-span-2">
          <Input id="emp-name" name="name" defaultValue={employee?.name ?? ""} required maxLength={80} autoComplete="off" />
        </Field>
        <Field label="Work email" htmlFor="emp-email" required error={errors.email}>
          <Input id="emp-email" name="email" type="email" defaultValue={employee?.email ?? ""} required maxLength={254} autoComplete="off" />
        </Field>
        <Field label="Phone" htmlFor="emp-phone" required error={errors.phone} hint="International format, e.g. +919820041122">
          <Input id="emp-phone" name="phone" type="tel" defaultValue={employee?.phone ?? ""} required maxLength={24} autoComplete="off" />
        </Field>
        <Field label="Role / title" htmlFor="emp-role" required error={errors.role}>
          <Input id="emp-role" name="role" defaultValue={employee?.role ?? ""} required maxLength={80} />
        </Field>
        <Field label="Department" htmlFor="emp-dept" required error={errors.department}>
          <Select id="emp-dept" name="department" defaultValue={employee?.department ?? ""} required>
            <option value="" disabled>Select department</option>
            {deptOptions.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </Select>
        </Field>
        <Field label="Status" htmlFor="emp-status" required error={errors.status}>
          <Select id="emp-status" name="status" defaultValue={employee?.status ?? "active"} required>
            <option value="active">Active</option>
            <option value="on_leave">On leave</option>
            <option value="probation">Probation</option>
            <option value="inactive">Inactive</option>
          </Select>
        </Field>
        <Field label="Employment type" htmlFor="emp-type" required error={errors.employmentType}>
          <Select id="emp-type" name="employmentType" defaultValue={employee?.employmentType ?? "full_time"} required>
            <option value="full_time">Full time</option>
            <option value="part_time">Part time</option>
            <option value="contract">Contract</option>
            <option value="intern">Intern</option>
          </Select>
        </Field>
        <Field label="Location" htmlFor="emp-location" required error={errors.location} className="sm:col-span-2">
          <Input id="emp-location" name="location" defaultValue={employee?.location ?? ""} required maxLength={80} />
        </Field>
      </div>

      <ActionFeedback result={state} />

      <div className="flex flex-wrap justify-end gap-2 border-t border-line pt-4">
        <Button variant="secondary" onClick={onCancel} disabled={pending}>
          Cancel
        </Button>
        <Button type="submit" variant="primary" disabled={pending || !canManage}>
          {pending ? "Saving…" : employee ? "Save changes" : "Create employee"}
        </Button>
      </div>
    </form>
  );
}
