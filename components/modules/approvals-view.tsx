"use client";

import { useMemo, useState } from "react";
import { ChevronRight, GitCompareArrows, ShieldCheck } from "lucide-react";
import {
  Badge,
  Button,
  Callout,
  Card,
  CardHeader,
  DetailList,
  PageHeader,
  PreviewBadge,
  PreviewFootnote,
  StatCard,
} from "@/components/ui/primitives";
import { DataTable, FilterBar, SearchInput, SegmentedControl, SelectFilter, Td, Th, Tr } from "@/components/ui/data";
import { Drawer } from "@/components/ui/overlays";
import { EmptyState, StateView } from "@/components/ui/states";
import { can, guardAction, type Principal } from "@/lib/auth/permissions";
import type { Approval } from "@/lib/data/types";
import { approvalStatusTone, riskTone } from "@/lib/ui/tones";
import { formatDateTime, titleCase } from "@/lib/utils";

type QueueMode = "pending" | "decided" | "all";
type Decision = "approve" | "reject" | "request_changes";

const DECISION_LABEL: Record<Decision, string> = {
  approve: "Approve",
  reject: "Reject",
  request_changes: "Request changes",
};

const DECISION_VERB: Record<Decision, string> = {
  approve: "approve",
  reject: "reject",
  request_changes: "request changes on",
};

export function ApprovalsView({ principal, approvals }: { principal: Principal | null; approvals: Approval[] }) {
  const [mode, setMode] = useState<QueueMode>("pending");
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [riskFilter, setRiskFilter] = useState("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [decision, setDecision] = useState<Decision>("approve");
  const [reason, setReason] = useState("");
  const [reasonTouched, setReasonTouched] = useState(false);

  const typeOptions = useMemo(
    () => Array.from(new Set(approvals.map((approval) => approval.type))).sort().map((value) => ({ value, label: value })),
    [approvals],
  );

  const filtersActive = query.trim() !== "" || typeFilter !== "all" || riskFilter !== "all";
  const resetFilters = () => {
    setQuery("");
    setTypeFilter("all");
    setRiskFilter("all");
  };

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return [...approvals]
      .sort((a, b) => b.requestedAt.localeCompare(a.requestedAt))
      .filter((approval) => {
        if (mode === "pending" && approval.status !== "pending") return false;
        if (mode === "decided" && approval.status === "pending") return false;
        if (typeFilter !== "all" && approval.type !== typeFilter) return false;
        if (riskFilter !== "all" && approval.risk !== riskFilter) return false;
        if (
          needle &&
          !`${approval.code} ${approval.title} ${approval.requesterName} ${approval.type} ${approval.summary}`
            .toLowerCase()
            .includes(needle)
        ) {
          return false;
        }
        return true;
      });
  }, [approvals, mode, query, typeFilter, riskFilter]);

  const selected = selectedId ? (approvals.find((approval) => approval.id === selectedId) ?? null) : null;
  const guard = guardAction(principal, "approvals.decide", { apiBacked: false });
  const forbidden = principal !== null && !can(principal, "preview.read");
  const status = forbidden ? "forbidden" : approvals.length === 0 ? "empty" : "ready";

  const pending = approvals.filter((approval) => approval.status === "pending");
  const highRiskPending = pending.filter((approval) => approval.risk === "high" || approval.risk === "critical");
  const approved = approvals.filter((approval) => approval.status === "approved");
  const rejected = approvals.filter((approval) => approval.status === "rejected" || approval.status === "changes_requested");

  const openApproval = (approval: Approval) => {
    setSelectedId(approval.id);
    setDecision("approve");
    setReason("");
    setReasonTouched(false);
  };

  const reasonRequired = decision !== "approve";
  const reasonError = reasonRequired && reason.trim().length === 0;
  const showReasonError = reasonRequired && (reasonTouched || reason.length > 0) && reasonError;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Console / Approvals"
        title="Approval queue"
        description="Human review for risky actions: workflow gates, WhatsApp sends, employee changes and integration changes. Decisions require a permission check, confirmation and an audit entry."
        meta={
          <>
            <PreviewBadge />
            <span className="text-xs text-muted">
              {pending.length} pending · {approvals.length} sample requests
            </span>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Pending decisions" value={String(pending.length)} hint="Waiting for a human reviewer" tone={pending.length > 0 ? "warning" : "success"} />
        <StatCard label="High or critical risk" value={String(highRiskPending.length)} hint="Among pending requests" tone="danger" />
        <StatCard label="Approved" value={String(approved.length)} hint="Historical sample decisions" tone="success" />
        <StatCard label="Rejected or changes requested" value={String(rejected.length)} hint="Reasons recorded in sample data" tone="neutral" />
      </div>

      <StateView
        status={status}
        forbiddenDescription="Your role does not grant access to the approval queue."
        emptyTitle="No approval requests"
        emptyDescription="Approval requests appear here once modules submit them to a approvals API."
      >
        <Card>
          <div className="flex flex-col gap-3 px-4 pt-4 sm:flex-row sm:items-start sm:justify-between sm:px-5">
            <div>
              <h2 className="text-sm font-semibold text-foreground">Decisions</h2>
              <p className="mt-1 text-xs text-muted">
                Approving, rejecting and requesting changes are disabled until sign-in and an approvals API exist.
              </p>
            </div>
            <SegmentedControl
              label="Approval queue filter"
              value={mode}
              onChange={setMode}
              options={[
                { value: "pending", label: "Pending" },
                { value: "decided", label: "Decided" },
                { value: "all", label: "All" },
              ]}
            />
          </div>
          <div className="mt-3" />
          <FilterBar onReset={resetFilters} showReset={filtersActive}>
            <SearchInput value={query} onChange={setQuery} label="Search approvals" placeholder="Search code, title, requester or type" />
            <SelectFilter label="Filter by request type" allLabel="All types" value={typeFilter} onChange={setTypeFilter} options={typeOptions} />
            <SelectFilter
              label="Filter by risk level"
              allLabel="All risk levels"
              value={riskFilter}
              onChange={setRiskFilter}
              options={["critical", "high", "medium", "low"].map((value) => ({ value, label: titleCase(value) }))}
            />
          </FilterBar>

          {filtered.length === 0 ? (
            <div className="p-4 sm:p-5">
              <EmptyState
                title={mode === "pending" ? "No pending approvals" : "No approval requests match these filters"}
                description={
                  mode === "pending"
                    ? "Nothing is waiting for a decision right now. Switch to Decided or All to review history."
                    : "Adjust the queue, type or risk filters, or reset them."
                }
                icon={<ShieldCheck aria-hidden="true" className="h-5 w-5" />}
              />
            </div>
          ) : (
            <DataTable caption="Approval queue" minWidth={940}>
              <thead>
                <tr>
                  <Th>Request</Th>
                  <Th>Requester</Th>
                  <Th>Type</Th>
                  <Th>Risk</Th>
                  <Th>Requested</Th>
                  <Th>Status</Th>
                  <Th align="right">
                    <span className="sr-only">Open</span>
                  </Th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((approval) => (
                  <Tr key={approval.id}>
                    <Td className="max-w-[320px]">
                      <span className="block font-mono text-[11px] text-faint">{approval.code}</span>
                      <span className="block truncate font-medium text-foreground" title={approval.title}>
                        {approval.title}
                      </span>
                    </Td>
                    <Td>
                      <span className="block text-sm text-foreground">{approval.requesterName}</span>
                      <span className="block text-[11px] text-faint">{approval.requesterRole}</span>
                    </Td>
                    <Td className="text-muted">{approval.type}</Td>
                    <Td>
                      <Badge tone={riskTone(approval.risk)}>{titleCase(approval.risk)}</Badge>
                    </Td>
                    <Td className="whitespace-nowrap font-mono text-xs text-muted">{formatDateTime(approval.requestedAt)}</Td>
                    <Td>
                      <Badge tone={approvalStatusTone(approval.status)} dot>
                        {titleCase(approval.status)}
                      </Badge>
                    </Td>
                    <Td align="right">
                      <button
                        type="button"
                        onClick={() => openApproval(approval)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border-strong bg-surface-2 text-muted transition-colors hover:bg-surface-3 hover:text-foreground"
                        aria-label={`Review approval ${approval.code}`}
                      >
                        <ChevronRight aria-hidden="true" className="h-4 w-4" />
                      </button>
                    </Td>
                  </Tr>
                ))}
              </tbody>
            </DataTable>
          )}
          <PreviewFootnote />
        </Card>
      </StateView>

      <Drawer
        open={Boolean(selected)}
        onClose={() => setSelectedId(null)}
        eyebrow={selected ? `Approval · ${selected.code}` : "Approval"}
        title={selected ? selected.title : ""}
        subtitle={
          selected
            ? `Requested by ${selected.requesterName} (${selected.requesterRole}) · ${formatDateTime(selected.requestedAt)}`
            : undefined
        }
        size="lg"
        footer={
          selected && selected.status === "pending" ? (
            <div className="flex flex-wrap items-start gap-3">
              <Button
                variant={decision === "reject" ? "danger" : "primary"}
                lockReason={guard.reason ?? undefined}
                icon={<ShieldCheck aria-hidden="true" className="h-3.5 w-3.5" />}
              >
                {DECISION_LABEL[decision]} request
              </Button>
              <span className="pt-2 text-[11px] leading-snug text-faint">
                Decisions require confirmation, a server-side permission check and an audit entry. Nothing is saved in
                preview.
              </span>
            </div>
          ) : null
        }
      >
        {selected ? (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={approvalStatusTone(selected.status)} dot>
                {titleCase(selected.status)}
              </Badge>
              <Badge tone={riskTone(selected.risk)}>{titleCase(selected.risk)} risk</Badge>
              <Badge tone="neutral">{selected.type}</Badge>
            </div>

            <Callout tone="neutral" title="Request summary">
              {selected.summary}
            </Callout>

            <section aria-label="Request details">
              <p className="eyebrow mb-3">Details</p>
              <DetailList items={selected.details.map((detail) => ({ label: detail.label, value: detail.value }))} />
            </section>

            {selected.diff.length > 0 ? (
              <section aria-label="Before and after preview">
                <p className="eyebrow mb-2 flex items-center gap-1.5">
                  <GitCompareArrows aria-hidden="true" className="h-3.5 w-3.5" />
                  Preview of change
                </p>
                <div className="space-y-3">
                  {selected.diff.map((entry) => (
                    <div key={entry.label} className="overflow-hidden rounded-lg border border-border">
                      <p className="border-b border-border bg-surface-2 px-3.5 py-2 text-xs font-medium text-foreground">
                        {entry.label}
                      </p>
                      <div className="grid gap-px bg-border sm:grid-cols-2">
                        <div className="bg-danger/5 p-3.5">
                          <p className="eyebrow text-danger">Before</p>
                          <p className="mt-1.5 whitespace-pre-wrap break-words text-xs leading-relaxed text-foreground">
                            {entry.before}
                          </p>
                        </div>
                        <div className="bg-success/5 p-3.5">
                          <p className="eyebrow text-success">After</p>
                          <p className="mt-1.5 whitespace-pre-wrap break-words text-xs leading-relaxed text-foreground">
                            {entry.after}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            ) : null}

            {selected.status === "pending" ? (
              <section aria-label="Decision">
                <p className="eyebrow mb-2">Your decision</p>
                <SegmentedControl
                  label="Decision"
                  value={decision}
                  onChange={(value) => {
                    setDecision(value);
                    setReasonTouched(true);
                  }}
                  options={[
                    { value: "approve", label: "Approve" },
                    { value: "reject", label: "Reject" },
                    { value: "request_changes", label: "Request changes" },
                  ]}
                />
                <div className="mt-3">
                  <label htmlFor="approval-reason" className="mb-1 block text-xs font-medium text-foreground">
                    Reason {reasonRequired ? <span className="text-danger">(required to {DECISION_VERB[decision]})</span> : "(optional)"}
                  </label>
                  <textarea
                    id="approval-reason"
                    value={reason}
                    onChange={(event) => setReason(event.target.value)}
                    onBlur={() => setReasonTouched(true)}
                    rows={3}
                    maxLength={500}
                    aria-invalid={showReasonError || undefined}
                    aria-describedby={showReasonError ? "approval-reason-error" : "approval-reason-hint"}
                    placeholder={
                      reasonRequired
                        ? `Explain why you are choosing to ${DECISION_VERB[decision]} this request…`
                        : "Add an optional note for the audit trail…"
                    }
                    className="field-input h-auto py-2 leading-relaxed"
                  />
                  {showReasonError ? (
                    <p id="approval-reason-error" role="alert" className="mt-1.5 text-xs font-medium text-danger">
                      A reason is required to {DECISION_VERB[decision]} an approval request.
                    </p>
                  ) : (
                    <p id="approval-reason-hint" className="mt-1.5 text-[11px] leading-relaxed text-muted">
                      Reasons are stored on the audit entry for every decision. {reason.length}/500 characters.
                    </p>
                  )}
                </div>
                <div className="mt-3">
                  <Callout tone="warning" title="Decisions are locked">
                    {guard.detail ??
                      "Approving, rejecting or requesting changes requires an authenticated principal with the approvals.decide capability and an approvals API."}
                  </Callout>
                </div>
              </section>
            ) : (
              <Callout tone="info" title="Already decided">
                This request is {titleCase(selected.status)}. Decision reasons and actor details are recorded with the
                request in the sample data.
              </Callout>
            )}

            <PreviewFootnote>Preview data — this approval request is a sample record.</PreviewFootnote>
          </>
        ) : null}
      </Drawer>
    </div>
  );
}
