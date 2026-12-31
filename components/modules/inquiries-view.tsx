"use client";

import { useMemo, useState } from "react";
import { CalendarClock, ChevronRight, Inbox, StickyNote } from "lucide-react";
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
import { DataTable, FilterBar, SearchInput, SelectFilter, Td, Th, Tr } from "@/components/ui/data";
import { Drawer } from "@/components/ui/overlays";
import { EmptyState, StateView } from "@/components/ui/states";
import { can, guardAction, type Principal } from "@/lib/auth/permissions";
import type { Inquiry, InquiryStatus } from "@/lib/data/types";
import { inquiryStatusTone, priorityTone } from "@/lib/ui/tones";
import { cn, formatDateTime, titleCase } from "@/lib/utils";

const STAGES: InquiryStatus[] = ["new", "contacted", "qualified", "proposal", "won", "lost"];

export function InquiriesView({
  principal,
  inquiries,
  owners,
}: {
  principal: Principal | null;
  inquiries: Inquiry[];
  owners: { id: string; name: string }[];
}) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [ownerFilter, setOwnerFilter] = useState("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const ownerName = (ownerId: string | null) =>
    ownerId ? (owners.find((owner) => owner.id === ownerId)?.name ?? "Unknown owner") : "Unassigned";

  const sourceOptions = useMemo(
    () => Array.from(new Set(inquiries.map((inquiry) => inquiry.source))).sort().map((value) => ({ value, label: titleCase(value) })),
    [inquiries],
  );
  const priorityOptions = useMemo(
    () => ["urgent", "high", "medium", "low"].map((value) => ({ value, label: titleCase(value) })),
    [],
  );
  const ownerOptions = useMemo(
    () => owners.map((owner) => ({ value: owner.id, label: owner.name })),
    [owners],
  );
  const stageCounts = useMemo(
    () =>
      Object.fromEntries(STAGES.map((stage) => [stage, inquiries.filter((inquiry) => inquiry.status === stage).length])) as Record<
        InquiryStatus,
        number
      >,
    [inquiries],
  );

  const filtersActive =
    query.trim() !== "" || statusFilter !== "all" || sourceFilter !== "all" || priorityFilter !== "all" || ownerFilter !== "all";
  const resetFilters = () => {
    setQuery("");
    setStatusFilter("all");
    setSourceFilter("all");
    setPriorityFilter("all");
    setOwnerFilter("all");
  };

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return inquiries.filter((inquiry) => {
      if (statusFilter !== "all" && inquiry.status !== statusFilter) return false;
      if (sourceFilter !== "all" && inquiry.source !== sourceFilter) return false;
      if (priorityFilter !== "all" && inquiry.priority !== priorityFilter) return false;
      if (ownerFilter !== "all") {
        if (ownerFilter === "unassigned" ? inquiry.ownerId !== null : inquiry.ownerId !== ownerFilter) return false;
      }
      if (
        needle &&
        !`${inquiry.code} ${inquiry.subject} ${inquiry.contactLabel} ${inquiry.summary} ${inquiry.tags.join(" ")}`
          .toLowerCase()
          .includes(needle)
      ) {
        return false;
      }
      return true;
    });
  }, [inquiries, query, statusFilter, sourceFilter, priorityFilter, ownerFilter]);

  const selected = selectedId ? (inquiries.find((inquiry) => inquiry.id === selectedId) ?? null) : null;
  const manageGuard = guardAction(principal, "inquiries.manage", { apiBacked: false });
  const forbidden = principal !== null && !can(principal, "preview.read");
  const status = forbidden ? "forbidden" : inquiries.length === 0 ? "empty" : "ready";
  const openCount = inquiries.filter((inquiry) => inquiry.status !== "won" && inquiry.status !== "lost").length;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Console / Inquiries"
        title="Inquiry pipeline"
        description="Track inquiries by source, stage, priority and owner. Assignment, status transitions and follow-ups are disabled until a CRM write API is connected."
        meta={
          <>
            <PreviewBadge />
            <span className="text-xs text-muted">{inquiries.length} sample inquiries</span>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Open inquiries" value={String(openCount)} hint="Everything before Won or Lost" tone="info" />
        <StatCard label="Unassigned" value={String(inquiries.filter((inquiry) => !inquiry.ownerId).length)} hint="Needs an owner" tone="warning" />
        <StatCard
          label="Urgent or high"
          value={String(inquiries.filter((inquiry) => inquiry.priority === "urgent" || inquiry.priority === "high").length)}
          hint="Priority filter required"
          tone="danger"
        />
        <StatCard label="Won" value={String(stageCounts.won)} hint={`${stageCounts.lost} lost`} tone="success" />
      </div>

      <StateView
        status={status}
        forbiddenDescription="Your role does not grant access to the inquiry pipeline."
        emptyTitle="No inquiries yet"
        emptyDescription="Inquiries appear here once a CRM or intake API is connected."
      >
        <Card>
          <CardHeader title="Pipeline stages" description="Select a stage to filter the list below." />
          <div className="mt-3 flex flex-wrap gap-2 px-4 sm:px-5">
            <button
              type="button"
              onClick={() => setStatusFilter("all")}
              aria-pressed={statusFilter === "all"}
              className={cn(
                "inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors",
                statusFilter === "all"
                  ? "border-primary/40 bg-primary/10 text-primary"
                  : "border-border-strong bg-surface-2 text-muted hover:text-foreground",
              )}
            >
              All stages
              <span className="font-mono">{inquiries.length}</span>
            </button>
            {STAGES.map((stage) => (
              <button
                key={stage}
                type="button"
                onClick={() => setStatusFilter(stage)}
                aria-pressed={statusFilter === stage}
                className={cn(
                  "inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors",
                  statusFilter === stage
                    ? "border-primary/40 bg-primary/10 text-primary"
                    : "border-border-strong bg-surface-2 text-muted hover:text-foreground",
                )}
              >
                {titleCase(stage)}
                <span className="font-mono">{stageCounts[stage]}</span>
              </button>
            ))}
          </div>

          <div className="mt-4" />
          <FilterBar onReset={resetFilters} showReset={filtersActive}>
            <SearchInput value={query} onChange={setQuery} label="Search inquiries" placeholder="Search code, subject, contact or tag" />
            <SelectFilter label="Filter by source" allLabel="All sources" value={sourceFilter} onChange={setSourceFilter} options={sourceOptions} />
            <SelectFilter
              label="Filter by status"
              allLabel="All stages"
              value={statusFilter}
              onChange={setStatusFilter}
              options={STAGES.map((stage) => ({ value: stage, label: titleCase(stage) }))}
            />
            <SelectFilter label="Filter by priority" allLabel="All priorities" value={priorityFilter} onChange={setPriorityFilter} options={priorityOptions} />
            <SelectFilter
              label="Filter by owner"
              allLabel="All owners"
              value={ownerFilter}
              onChange={setOwnerFilter}
              options={[{ value: "unassigned", label: "Unassigned" }, ...ownerOptions]}
            />
          </FilterBar>

          {filtered.length === 0 ? (
            <div className="p-4 sm:p-5">
              <EmptyState
                title="No inquiries match these filters"
                description="Adjust the stage, source, priority or owner filters, or reset them."
                icon={<Inbox aria-hidden="true" className="h-5 w-5" />}
              />
            </div>
          ) : (
            <DataTable caption="Inquiry pipeline" minWidth={1020}>
              <thead>
                <tr>
                  <Th>Inquiry</Th>
                  <Th>Contact</Th>
                  <Th>Source</Th>
                  <Th>Stage</Th>
                  <Th>Priority</Th>
                  <Th>Owner</Th>
                  <Th>Next follow-up</Th>
                  <Th>Updated</Th>
                  <Th align="right">
                    <span className="sr-only">Open</span>
                  </Th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((inquiry) => (
                  <Tr key={inquiry.id}>
                    <Td className="max-w-[280px]">
                      <span className="block font-mono text-[11px] text-faint">{inquiry.code}</span>
                      <span className="block truncate font-medium text-foreground" title={inquiry.subject}>
                        {inquiry.subject}
                      </span>
                    </Td>
                    <Td className="max-w-[160px] truncate text-muted">{inquiry.contactLabel}</Td>
                    <Td className="text-muted">{titleCase(inquiry.source)}</Td>
                    <Td>
                      <Badge tone={inquiryStatusTone(inquiry.status)} dot>
                        {titleCase(inquiry.status)}
                      </Badge>
                    </Td>
                    <Td>
                      <Badge tone={priorityTone(inquiry.priority)}>{titleCase(inquiry.priority)}</Badge>
                    </Td>
                    <Td className={inquiry.ownerId ? "text-foreground" : "text-faint"}>{ownerName(inquiry.ownerId)}</Td>
                    <Td className="whitespace-nowrap font-mono text-xs text-muted">
                      {inquiry.nextFollowUpAt ? formatDateTime(inquiry.nextFollowUpAt) : "—"}
                    </Td>
                    <Td className="whitespace-nowrap font-mono text-xs text-muted">{formatDateTime(inquiry.updatedAt)}</Td>
                    <Td align="right">
                      <button
                        type="button"
                        onClick={() => setSelectedId(inquiry.id)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border-strong bg-surface-2 text-muted transition-colors hover:bg-surface-3 hover:text-foreground"
                        aria-label={`Open inquiry ${inquiry.code}`}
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
        eyebrow={selected ? `Inquiry · ${selected.code}` : "Inquiry"}
        title={selected ? selected.subject : ""}
        subtitle={selected ? `${selected.contactLabel} · ${titleCase(selected.source)}` : undefined}
        footer={
          selected ? (
            <div className="flex flex-wrap items-start gap-3">
              <Button variant="primary" lockReason={manageGuard.reason ?? undefined}>
                Save changes
              </Button>
              <Button variant="secondary" lockReason={manageGuard.reason ?? undefined}>
                Schedule follow-up
              </Button>
            </div>
          ) : null
        }
      >
        {selected ? (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={inquiryStatusTone(selected.status)} dot>
                {titleCase(selected.status)}
              </Badge>
              <Badge tone={priorityTone(selected.priority)}>{titleCase(selected.priority)} priority</Badge>
              <Badge tone="neutral">{titleCase(selected.source)}</Badge>
            </div>

            <Callout tone="neutral" title="Summary">
              {selected.summary}
            </Callout>

            <section aria-label="Inquiry details">
              <p className="eyebrow mb-3">Details</p>
              <DetailList
                items={[
                  { label: "Owner", value: ownerName(selected.ownerId) },
                  { label: "Contact label", value: selected.contactLabel },
                  { label: "Created", value: formatDateTime(selected.createdAt) },
                  { label: "Updated", value: formatDateTime(selected.updatedAt) },
                  { label: "Next follow-up", value: selected.nextFollowUpAt ? formatDateTime(selected.nextFollowUpAt) : "Not scheduled" },
                  { label: "Tags", value: selected.tags.length > 0 ? selected.tags.join(", ") : "None" },
                ]}
              />
            </section>

            <Callout tone="info" title="Contact details">
              This preview record only holds a placeholder contact label. Real names, email addresses and phone numbers
              appear here only when supplied by a connected CRM API.
            </Callout>

            <section aria-label="Assignment and status transitions">
              <p className="eyebrow mb-2">Assignment &amp; status</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="inquiry-owner" className="mb-1 block text-xs text-muted">
                    Owner
                  </label>
                  <select id="inquiry-owner" defaultValue={selected.ownerId ?? "unassigned"} disabled className="field-input">
                    <option value="unassigned">Unassigned</option>
                    {ownerOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="inquiry-stage" className="mb-1 block text-xs text-muted">
                    Stage
                  </label>
                  <select id="inquiry-stage" defaultValue={selected.status} disabled className="field-input">
                    {STAGES.map((stage) => (
                      <option key={stage} value={stage}>
                        {titleCase(stage)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="mt-3">
                <label htmlFor="inquiry-note" className="mb-1 block text-xs text-muted">
                  Add note
                </label>
                <textarea
                  id="inquiry-note"
                  rows={2}
                  disabled
                  placeholder="Notes are disabled until a CRM write API is connected."
                  className="field-input h-auto py-2"
                />
              </div>
              <div className="mt-2">
                <Callout tone="warning" title="Read-only in preview">
                  {manageGuard.detail ?? "Updates require an authenticated principal and an inquiry write API."}
                </Callout>
              </div>
            </section>

            <section aria-label="Notes">
              <div className="mb-2 flex items-center justify-between">
                <p className="eyebrow">Notes</p>
                <Badge tone="neutral">{selected.notes.length}</Badge>
              </div>
              {selected.notes.length === 0 ? (
                <p className="rounded-lg border border-dashed border-border-strong px-3.5 py-4 text-xs text-muted">
                  No notes recorded for this inquiry.
                </p>
              ) : (
                <ul className="space-y-2.5">
                  {selected.notes.map((note) => (
                    <li key={note.id} className="rounded-lg border border-border bg-surface-2 p-3.5">
                      <div className="flex items-center gap-2 text-[11px] text-faint">
                        <StickyNote aria-hidden="true" className="h-3.5 w-3.5" />
                        <span className="text-muted">{note.authorName}</span>
                        <span className="font-mono">{formatDateTime(note.at)}</span>
                      </div>
                      <p className="mt-1.5 text-sm leading-relaxed text-foreground">{note.body}</p>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {selected.nextFollowUpAt ? (
              <Callout tone="accent" title="Follow-up scheduled" icon={<CalendarClock aria-hidden="true" className="h-4 w-4" />}>
                Next follow-up is set for {formatDateTime(selected.nextFollowUpAt)}. Follow-up actions are locked in preview.
              </Callout>
            ) : null}

            <PreviewFootnote>Preview data — this inquiry is a sample record.</PreviewFootnote>
          </>
        ) : null}
      </Drawer>
    </div>
  );
}
