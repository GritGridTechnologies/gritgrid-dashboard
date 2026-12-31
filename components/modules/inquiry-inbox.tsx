"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Mail, Phone, Search } from "lucide-react";
import type { Employee, Inquiry } from "@/lib/domain/types";
import { INQUIRY_STATUS_TONE, PRIORITY_TONE } from "@/lib/ui/tones";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/form";
import { Drawer } from "@/components/ui/overlay";
import { EmptyState } from "@/components/ui/states";
import { Table, TableWrap, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { InquiryUpdateForm } from "@/components/modules/inquiry-update-form";
import { formatDateTime, titleCase } from "@/lib/utils";

const PER_PAGE = 8;

export function InquiryInbox({
  inquiries,
  employees,
  canWrite,
  permissionMessage,
}: {
  inquiries: Inquiry[];
  employees: Employee[];
  canWrite: boolean;
  permissionMessage: string;
}) {
  const [query, setQuery] = useState("");
  const [source, setSource] = useState("all");
  const [status, setStatus] = useState("all");
  const [assignee, setAssignee] = useState("all");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Inquiry | null>(null);

  const sources = useMemo(() => [...new Set(inquiries.map((i) => i.source))].sort(), [inquiries]);
  const assignees = useMemo(
    () => [...new Map(inquiries.filter((i) => i.assigneeId).map((i) => [i.assigneeId as string, i.assigneeName ?? i.assigneeId as string])).entries()],
    [inquiries],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return inquiries.filter((i) => {
      if (source !== "all" && i.source !== source) return false;
      if (status !== "all" && i.status !== status) return false;
      if (assignee === "unassigned" && i.assigneeId !== null) return false;
      if (assignee !== "all" && assignee !== "unassigned" && i.assigneeId !== assignee) return false;
      if (q && !`${i.ref} ${i.contactName} ${i.company ?? ""} ${i.subject} ${i.email}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [inquiries, query, source, status, assignee]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * PER_PAGE;
  const rows = filtered.slice(start, start + PER_PAGE);

  const reset = () => {
    setQuery("");
    setSource("all");
    setStatus("all");
    setAssignee("all");
    setPage(1);
  };
  const hasFilters = Boolean(query) || source !== "all" || status !== "all" || assignee !== "all";

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-4 lg:flex-row lg:items-center">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" aria-hidden="true" />
          <Input
            aria-label="Search inquiries"
            placeholder="Search reference, contact, company or subject…"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            className="pl-9"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <Select aria-label="Filter by source" value={source} onChange={(e) => { setSource(e.target.value); setPage(1); }} className="w-auto min-w-32">
            <option value="all">All sources</option>
            {sources.map((s) => (
              <option key={s} value={s}>{titleCase(s)}</option>
            ))}
          </Select>
          <Select aria-label="Filter by status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="w-auto min-w-36">
            <option value="all">All statuses</option>
            <option value="new">New</option>
            <option value="in_progress">In progress</option>
            <option value="waiting">Waiting</option>
            <option value="resolved">Resolved</option>
            <option value="closed">Closed</option>
          </Select>
          <Select aria-label="Filter by assignee" value={assignee} onChange={(e) => { setAssignee(e.target.value); setPage(1); }} className="w-auto min-w-36">
            <option value="all">All assignees</option>
            <option value="unassigned">Unassigned</option>
            {assignees.map(([id, name]) => (
              <option key={id} value={id}>{name}</option>
            ))}
          </Select>
          {hasFilters ? <Button variant="ghost" size="sm" onClick={reset}>Clear</Button> : null}
        </div>
      </div>

      <p className="text-xs text-faint" role="status">
        Showing {filtered.length === 0 ? 0 : start + 1}–{Math.min(start + PER_PAGE, filtered.length)} of {filtered.length} inquiries
      </p>

      {rows.length === 0 ? (
        <EmptyState
          title="No inquiries match these filters"
          description="Try another source, assignee or search term."
          action={<Button variant="secondary" size="sm" onClick={reset}>Reset filters</Button>}
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-line bg-surface card-shadow">
          <TableWrap>
            <Table>
              <THead>
                <TR className="hover:bg-transparent">
                  <TH>Reference</TH>
                  <TH>Contact</TH>
                  <TH>Subject</TH>
                  <TH>Source</TH>
                  <TH>Status</TH>
                  <TH>Priority</TH>
                  <TH>Assignee</TH>
                  <TH>Received</TH>
                </TR>
              </THead>
              <TBody>
                {rows.map((i) => (
                  <TR key={i.id}>
                    <TD className="whitespace-nowrap font-mono text-xs font-semibold text-ink">{i.ref}</TD>
                    <TD>
                      <p className="font-medium text-ink">{i.contactName}</p>
                      <p className="text-xs text-muted">{i.company ?? "Individual"}</p>
                    </TD>
                    <TD className="w-60 max-w-60">
                      <div className="w-52 max-w-full overflow-hidden">
                        <button type="button" onClick={() => setSelected(i)} className="block w-full truncate rounded text-left font-medium text-accent hover:text-lavender hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lavender">
                          {i.subject}
                        </button>
                      </div>
                    </TD>
                    <TD className="text-muted">{titleCase(i.source)}</TD>
                    <TD><Badge tone={INQUIRY_STATUS_TONE[i.status]}>{titleCase(i.status)}</Badge></TD>
                    <TD><Badge tone={PRIORITY_TONE[i.priority]}>{titleCase(i.priority)}</Badge></TD>
                    <TD className="text-muted">{i.assigneeName ?? <span className="text-warn">Unassigned</span>}</TD>
                    <TD className="whitespace-nowrap font-mono text-xs text-muted">{formatDateTime(i.createdAt)}</TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          </TableWrap>
          <div className="flex items-center justify-between border-t border-line px-4 py-3">
            <p className="text-xs text-faint">Page {safePage} of {totalPages}</p>
            <div className="flex gap-2">
              <Button variant="secondary" size="sm" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={safePage <= 1}>Previous</Button>
              <Button variant="secondary" size="sm" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={safePage >= totalPages}>Next</Button>
            </div>
          </div>
        </div>
      )}

      <Drawer
        open={selected !== null}
        onClose={() => setSelected(null)}
        title={selected ? `${selected.ref} · ${selected.subject}` : "Inquiry"}
        description={selected ? `${selected.contactName}${selected.company ? ` · ${selected.company}` : ""}` : undefined}
        width="max-w-xl"
        footer={
          selected ? (
            <Link
              href={`/inquiries/${selected.id}`}
              className="inline-flex h-8 items-center rounded-lg border border-brand/25 bg-elevated px-3 text-xs font-semibold text-lavender transition-colors hover:border-brand/50 hover:bg-navy-2"
            >
              Open full view
            </Link>
          ) : null
        }
      >
        {selected ? (
          <div className="space-y-5">
            <div className="flex flex-wrap gap-1.5">
              <Badge tone={INQUIRY_STATUS_TONE[selected.status]}>{titleCase(selected.status)}</Badge>
              <Badge tone={PRIORITY_TONE[selected.priority]}>{titleCase(selected.priority)} priority</Badge>
              <Badge tone="outline">{titleCase(selected.source)}</Badge>
            </div>
            <div className="grid gap-2 rounded-lg border border-line bg-surface-2 p-3 text-sm">
              <span className="flex items-center gap-2 break-all text-ink"><Mail className="h-3.5 w-3.5 shrink-0 text-muted" aria-hidden="true" />{selected.email}</span>
              <span className="flex items-center gap-2 text-ink"><Phone className="h-3.5 w-3.5 shrink-0 text-muted" aria-hidden="true" />{selected.phone}</span>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-faint">Message</p>
              <p className="mt-1.5 whitespace-pre-wrap rounded-lg border border-line bg-surface p-3 text-sm leading-relaxed text-ink">{selected.message}</p>
            </div>
            {selected.notes.length > 0 ? (
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-faint">Notes</p>
                <ul className="mt-2 space-y-2">
                  {selected.notes.map((n) => (
                    <li key={n.id} className="rounded-lg border border-line bg-surface-2 px-3 py-2.5">
                      <p className="text-sm leading-relaxed text-ink">{n.body}</p>
                      <p className="mt-1 text-[11px] text-faint">{n.author} · {formatDateTime(n.createdAt)}</p>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            <div className="border-t border-line pt-4">
              <p className="mb-3 text-sm font-semibold text-ink">Update inquiry</p>
              <InquiryUpdateForm
                key={`${selected.id}-${selected.updatedAt}`}
                inquiry={selected}
                employees={employees}
                canWrite={canWrite}
                permissionMessage={permissionMessage}
              />
            </div>
          </div>
        ) : null}
      </Drawer>
    </div>
  );
}
