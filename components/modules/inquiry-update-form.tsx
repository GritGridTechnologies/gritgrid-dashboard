"use client";

import { useActionState, useState } from "react";
import type { Employee, Inquiry } from "@/lib/domain/types";
import { updateInquiry } from "@/lib/actions/inquiries";
import { ActionFeedback } from "@/components/actions/action-feedback";
import { Button } from "@/components/ui/button";
import { Field, Select, Textarea } from "@/components/ui/form";
import { PermissionDenied } from "@/components/ui/states";

export function InquiryUpdateForm({
  inquiry,
  employees,
  canWrite,
  permissionMessage,
}: {
  inquiry: Inquiry;
  employees: Employee[];
  canWrite: boolean;
  permissionMessage: string;
}) {
  const [state, formAction, pending] = useActionState(updateInquiry, null);
  const [status, setStatus] = useState(inquiry.status);
  const [assigneeId, setAssigneeId] = useState(inquiry.assigneeId ?? "");
  const [note, setNote] = useState("");

  const errors = state && !state.ok ? state.fieldErrors ?? {} : {};

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="inquiryId" value={inquiry.id} />

      {!canWrite ? <PermissionDenied title="Inquiry changes are locked" description={permissionMessage} /> : null}

      <Field label="Status" htmlFor={`inq-status-${inquiry.id}`} required error={errors.status}>
        <Select id={`inq-status-${inquiry.id}`} name="status" value={status} onChange={(e) => setStatus(e.target.value as Inquiry["status"])}>
          <option value="new">New</option>
          <option value="in_progress">In progress</option>
          <option value="waiting">Waiting on customer</option>
          <option value="resolved">Resolved</option>
          <option value="closed">Closed</option>
        </Select>
      </Field>

      <Field label="Assignee" htmlFor={`inq-assignee-${inquiry.id}`} error={errors.assigneeId}>
        <Select id={`inq-assignee-${inquiry.id}`} name="assigneeId" value={assigneeId} onChange={(e) => setAssigneeId(e.target.value)}>
          <option value="">Unassigned</option>
          {employees.map((e) => (
            <option key={e.id} value={e.id}>
              {e.name} — {e.department}
            </option>
          ))}
        </Select>
      </Field>

      <Field
        label="Add a note"
        htmlFor={`inq-note-${inquiry.id}`}
        error={errors.note}
        hint="Required when status is set to Waiting on customer. Notes are visible to the operations team."
      >
        <Textarea
          id={`inq-note-${inquiry.id}`}
          name="note"
          value={note}
          maxLength={2000}
          onChange={(e) => setNote(e.target.value)}
          placeholder="What happened, and what is the next step?"
        />
      </Field>

      <ActionFeedback result={state} />

      <Button type="submit" variant="primary" disabled={pending || !canWrite} className="w-full">
        {pending ? "Saving…" : "Save inquiry update"}
      </Button>
    </form>
  );
}
