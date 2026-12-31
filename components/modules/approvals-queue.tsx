"use client";

import { useActionState, useState, useTransition } from "react";
import { Check, Clock3, ShieldAlert, X } from "lucide-react";
import type { Approval } from "@/lib/domain/types";
import { decideApproval } from "@/lib/actions/approvals";
import { APPROVAL_STATUS_TONE, RISK_TONE } from "@/lib/ui/tones";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, Textarea } from "@/components/ui/form";
import { ConfirmDialog, Drawer } from "@/components/ui/overlay";
import { EmptyState, PermissionDenied } from "@/components/ui/states";
import { ActionFeedback } from "@/components/actions/action-feedback";
import { formatDateTime, titleCase } from "@/lib/utils";

type Tab = "pending" | "decided" | "all";

export function ApprovalsQueue({
  approvals,
  canDecide,
  permissionMessage,
}: {
  approvals: Approval[];
  canDecide: boolean;
  permissionMessage: string;
}) {
  const [tab, setTab] = useState<Tab>("pending");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [pendingDecision, setPendingDecision] = useState<"approve" | "reject" | null>(null);
  const [state, formAction] = useActionState(decideApproval, null);
  const [isPending, startTransition] = useTransition();

  const selected = approvals.find((a) => a.id === selectedId) ?? null;

  const pendingCount = approvals.filter((a) => a.status === "pending").length;
  const decidedCount = approvals.length - pendingCount;

  const items = approvals
    .filter((a) => (tab === "all" ? true : tab === "pending" ? a.status === "pending" : a.status !== "pending"))
    .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));

  const tabs: { id: Tab; label: string; count: number }[] = [
    { id: "pending", label: "Pending", count: pendingCount },
    { id: "decided", label: "Decided", count: decidedCount },
    { id: "all", label: "All", count: approvals.length },
  ];

  const submitDecision = () => {
    if (!selected || !pendingDecision) return;
    const fd = new FormData();
    fd.set("approvalId", selected.id);
    fd.set("decision", pendingDecision);
    fd.set("reason", reason);
    fd.set("confirmed", "true");
    startTransition(() => {
      formAction(fd);
    });
    setPendingDecision(null);
    setSelectedId(null);
    setReason("");
  };

  const closeDrawer = () => {
    setSelectedId(null);
    setReason("");
  };

  return (
    <div className="space-y-4">
      <ActionFeedback result={state} />

      <div role="tablist" aria-label="Approval queue" className="inline-flex max-w-full flex-wrap gap-1 rounded-lg border border-line bg-surface p-1">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lavender ${
              tab === t.id
                ? "bg-brand/20 text-lavender ring-1 ring-inset ring-brand/30"
                : "text-muted hover:bg-elevated hover:text-ink"
            }`}
          >
            {t.label}
            <span className={`rounded px-1 font-mono text-[10px] ${tab === t.id ? "bg-brand/25 text-lavender" : "bg-elevated text-muted"}`}>{t.count}</span>
          </button>
        ))}
      </div>

      {items.length === 0 ? (
        <EmptyState
          title={tab === "pending" ? "No approvals waiting" : "No approvals in this view"}
          description={tab === "pending" ? "Every request has been reviewed. New requests appear here for human decision." : "Switch tabs to review other approval records."}
        />
      ) : (
        <ul className="grid gap-3">
          {items.map((a) => (
            <li key={a.id}>
              <article className="panel-sheen rounded-xl border border-line bg-surface p-4 card-shadow transition-[border-color,box-shadow] hover:border-brand/30 hover:shadow-glow">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${a.risk === "high" ? "bg-danger-soft text-danger" : a.risk === "medium" ? "bg-warn-soft text-warn" : "bg-surface-2 text-muted"}`}>
                      <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[11px] font-semibold text-faint">{a.ref}</span>
                        <Badge tone={RISK_TONE[a.risk]}>{titleCase(a.risk)} risk</Badge>
                        <Badge tone={APPROVAL_STATUS_TONE[a.status]}>{titleCase(a.status)}</Badge>
                      </div>
                      <h2 className="mt-1 text-balance text-sm font-semibold leading-snug text-ink">{a.title}</h2>
                      <p className="mt-1 text-xs text-muted">
                        {a.requesterName} · {a.requesterRole} · {a.type} · {a.module}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="hidden font-mono text-[11px] text-faint sm:inline">{formatDateTime(a.submittedAt)} IST</span>
                    <Button variant={a.status === "pending" ? "primary" : "secondary"} size="sm" onClick={() => { setSelectedId(a.id); setReason(""); }}>
                      {a.status === "pending" ? "Review" : "View"}
                    </Button>
                  </div>
                </div>
              </article>
            </li>
          ))}
        </ul>
      )}

      <Drawer
        open={selected !== null}
        onClose={closeDrawer}
        title={selected ? selected.title : "Approval"}
        description={selected ? `${selected.ref} · requested by ${selected.requesterName}` : undefined}
        width="max-w-xl"
      >
        {selected ? (
          <div className="space-y-5">
            <div className="flex flex-wrap gap-1.5">
              <Badge tone={RISK_TONE[selected.risk]}>{titleCase(selected.risk)} risk</Badge>
              <Badge tone={APPROVAL_STATUS_TONE[selected.status]}>{titleCase(selected.status)}</Badge>
              <Badge tone="outline">{selected.type}</Badge>
              <Badge tone="outline">{selected.module}</Badge>
            </div>

            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-faint">Request details</p>
              <p className="mt-1.5 whitespace-pre-wrap rounded-lg border border-line bg-surface-2 p-3.5 text-sm leading-relaxed text-ink">
                {selected.details}
              </p>
            </div>

            <dl className="grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-lg border border-line bg-surface-2 p-3">
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-faint">Requester</dt>
                <dd className="mt-1 text-ink">{selected.requesterName}</dd>
                <dd className="text-xs text-muted">{selected.requesterRole}</dd>
              </div>
              <div className="rounded-lg border border-line bg-surface-2 p-3">
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-faint">Submitted</dt>
                <dd className="mt-1 font-mono text-xs text-ink">{formatDateTime(selected.submittedAt)} IST</dd>
              </div>
            </dl>

            {selected.status === "pending" ? (
              <div className="space-y-4 border-t border-line pt-4">
                <div>
                  <h3 className="text-sm font-semibold text-ink">Decision</h3>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted">
                    Approving or rejecting is recorded against your operator identity and written to the audit trail. A reason is required to reject.
                  </p>
                </div>

                {!canDecide ? <PermissionDenied title="Decisions are locked" description={permissionMessage} /> : null}

                <Field label="Reason / note" htmlFor="approval-reason" hint="Required for rejection. Included in the audit record.">
                  <Textarea
                    id="approval-reason"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    maxLength={500}
                    disabled={!canDecide}
                    placeholder="Why is this being approved or rejected?"
                  />
                </Field>

                <ActionFeedback result={state} />

                <div className="flex flex-wrap justify-end gap-2">
                  <Button
                    variant="danger"
                    disabled={!canDecide || reason.trim().length < 4 || isPending}
                    title={reason.trim().length < 4 ? "Add a reason before rejecting" : undefined}
                    onClick={() => setPendingDecision("reject")}
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                    Reject
                  </Button>
                  <Button variant="primary" disabled={!canDecide || isPending} onClick={() => setPendingDecision("approve")}>
                    <Check className="h-4 w-4" aria-hidden="true" />
                    Approve
                  </Button>
                </div>
              </div>
            ) : (
              <div className="rounded-lg border border-line bg-surface-2 p-3.5 text-sm">
                <p className="flex items-center gap-2 font-medium text-ink">
                  <Clock3 className="h-4 w-4 text-muted" aria-hidden="true" />
                  {titleCase(selected.status)} by {selected.decidedBy ?? "Unknown"}
                </p>
                {selected.decidedAt ? <p className="mt-1 font-mono text-[11px] text-faint">{formatDateTime(selected.decidedAt)} IST</p> : null}
                {selected.decisionReason ? <p className="mt-2 leading-relaxed text-muted">{selected.decisionReason}</p> : null}
              </div>
            )}
          </div>
        ) : null}
      </Drawer>

      <ConfirmDialog
        open={pendingDecision !== null}
        onClose={() => setPendingDecision(null)}
        onConfirm={submitDecision}
        title={pendingDecision === "reject" ? "Reject this approval?" : "Approve this approval?"}
        description={
          selected
            ? `${pendingDecision === "reject" ? "Reject" : "Approve"} "${selected.title}" (${selected.ref}). ${selected.risk === "high" ? "This is a high-risk request. " : ""}Your decision is sent to the authenticated backend, recorded against your identity and written to the audit trail.`
            : undefined
        }
        confirmLabel={pendingDecision === "reject" ? "Reject request" : "Approve request"}
        tone={pendingDecision === "reject" ? "danger" : "primary"}
        pending={isPending}
      >
        {reason.trim() ? (
          <p className="rounded-lg border border-line bg-surface-2 px-3.5 py-2.5 text-xs leading-relaxed text-muted">
            <span className="font-semibold text-ink">Reason:</span> {reason.trim()}
          </p>
        ) : (
          <p className="rounded-lg border border-line bg-surface-2 px-3.5 py-2.5 text-xs leading-relaxed text-muted">
            No reason provided.
          </p>
        )}
      </ConfirmDialog>
    </div>
  );
}
