"use client";

import { useMemo, useState } from "react";
import { Search, ShieldCheck } from "lucide-react";
import type { AuditLogEntry } from "@/lib/domain/types";
import { AUDIT_RESULT_TONE } from "@/lib/ui/tones";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/form";
import { Drawer } from "@/components/ui/overlay";
import { EmptyState } from "@/components/ui/states";
import { Table, TableWrap, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { formatDateTime, titleCase } from "@/lib/utils";

const PER_PAGE = 12;

export function AuditLogExplorer({ entries }: { entries: AuditLogEntry[] }) {
  const [query, setQuery] = useState("");
  const [moduleFilter, setModuleFilter] = useState("all");
  const [resultFilter, setResultFilter] = useState("all");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<AuditLogEntry | null>(null);

  const modules = useMemo(() => [...new Set(entries.map((e) => e.module))].sort(), [entries]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter((e) => {
      if (moduleFilter !== "all" && e.module !== moduleFilter) return false;
      if (resultFilter !== "all" && e.result !== resultFilter) return false;
      if (sourceFilter === "log-only" && e.persistence !== "log-only") return false;
      if (sourceFilter === "backend" && e.persistence !== "backend") return false;
      if (q && !`${e.actorName} ${e.action} ${e.entity} ${e.module} ${e.ip ?? ""}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [entries, query, moduleFilter, resultFilter, sourceFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const rows = filtered.slice((safePage - 1) * PER_PAGE, safePage * PER_PAGE);

  const hasFilters = Boolean(query) || moduleFilter !== "all" || resultFilter !== "all" || sourceFilter !== "all";
  const reset = () => {
    setQuery("");
    setModuleFilter("all");
    setResultFilter("all");
    setSourceFilter("all");
    setPage(1);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-4 lg:flex-row lg:items-center">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" aria-hidden="true" />
          <Input
            aria-label="Search audit logs"
            placeholder="Search actor, action, entity, module or IP…"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            className="pl-9"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <Select aria-label="Filter by module" value={moduleFilter} onChange={(e) => { setModuleFilter(e.target.value); setPage(1); }} className="w-auto min-w-36">
            <option value="all">All modules</option>
            {modules.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </Select>
          <Select aria-label="Filter by result" value={resultFilter} onChange={(e) => { setResultFilter(e.target.value); setPage(1); }} className="w-auto min-w-32">
            <option value="all">All results</option>
            <option value="success">Success</option>
            <option value="attempted">Attempted</option>
            <option value="denied">Denied</option>
            <option value="blocked">Blocked</option>
            <option value="failed">Failed</option>
          </Select>
          <Select aria-label="Filter by source" value={sourceFilter} onChange={(e) => { setSourceFilter(e.target.value); setPage(1); }} className="w-auto min-w-44">
            <option value="all">All sources</option>
            <option value="backend">Backend audit</option>
            <option value="log-only">Log only (not persisted)</option>
          </Select>
          {hasFilters ? <Button variant="ghost" size="sm" onClick={reset}>Clear</Button> : null}
        </div>
      </div>

      <p className="text-xs text-faint" role="status">
        Showing {filtered.length === 0 ? 0 : (safePage - 1) * PER_PAGE + 1}–{Math.min(safePage * PER_PAGE, filtered.length)} of {filtered.length} entries
      </p>

      {rows.length === 0 ? (
        <EmptyState
          title="No audit entries match these filters"
          description="Widen the filters to review the complete action trail."
          action={<Button variant="secondary" size="sm" onClick={reset}>Reset filters</Button>}
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-line bg-surface card-shadow">
          <TableWrap>
            <Table>
              <THead>
                <TR className="hover:bg-transparent">
                  <TH>Timestamp</TH>
                  <TH>Actor</TH>
                  <TH>Action</TH>
                  <TH>Module</TH>
                  <TH>Entity</TH>
                  <TH>Result</TH>
                  <TH>Source</TH>
                </TR>
              </THead>
              <TBody>
                {rows.map((e) => (
                  <TR key={e.id} className="cursor-pointer" onClick={() => setSelected(e)}>
                    <TD className="whitespace-nowrap font-mono text-xs text-muted">{formatDateTime(e.timestamp)}</TD>
                    <TD>
                      <p className="font-medium text-ink">{e.actorName}</p>
                      <p className="text-xs text-muted">{e.actorRole}</p>
                    </TD>
                    <TD>
                      <button
                        type="button"
                        className="rounded font-mono text-xs text-accent hover:text-lavender hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lavender"
                        onClick={(ev) => {
                          ev.stopPropagation();
                          setSelected(e);
                        }}
                      >
                        {e.action}
                      </button>
                    </TD>
                    <TD className="text-muted">{e.module}</TD>
                    <TD className="font-mono text-xs text-muted">{e.entity}</TD>
                    <TD><Badge tone={AUDIT_RESULT_TONE[e.result]}>{titleCase(e.result)}</Badge></TD>
                    <TD>
                      {e.persistence === "log-only" ? (
                        <Badge tone="warn">Log only</Badge>
                      ) : (
                        <Badge tone="outline">Backend</Badge>
                      )}
                    </TD>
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
        title="Audit entry"
        description={selected ? `${selected.action} · ${formatDateTime(selected.timestamp)} IST` : undefined}
        width="max-w-xl"
      >
        {selected ? (
          <div className="space-y-5">
            <div className="flex flex-wrap gap-1.5">
              <Badge tone={AUDIT_RESULT_TONE[selected.result]}>{titleCase(selected.result)}</Badge>
              {selected.persistence === "log-only" ? <Badge tone="warn">Log only — not persisted</Badge> : <Badge tone="outline">Backend audit</Badge>}
            </div>
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-lg border border-line bg-surface-2 p-3">
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-faint">Actor</dt>
                <dd className="mt-1 text-ink">{selected.actorName}</dd>
                <dd className="text-xs text-muted">{selected.actorRole}</dd>
              </div>
              <div className="rounded-lg border border-line bg-surface-2 p-3">
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-faint">Entity</dt>
                <dd className="mt-1 font-mono text-xs text-ink">{selected.entity}</dd>
              </div>
              <div className="rounded-lg border border-line bg-surface-2 p-3">
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-faint">Module</dt>
                <dd className="mt-1 text-ink">{selected.module}</dd>
              </div>
              <div className="rounded-lg border border-line bg-surface-2 p-3">
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-faint">Source IP</dt>
                <dd className="mt-1 font-mono text-xs text-ink">{selected.ip ?? "Not recorded"}</dd>
              </div>
            </dl>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-faint">Action</p>
              <p className="mt-1 font-mono text-xs text-ink">{selected.action}</p>
            </div>
            <div>
              <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-faint">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Metadata (sensitive keys redacted)
              </p>
              <pre className="scroll-thin max-h-72 overflow-auto rounded-lg border border-line bg-canvas p-3.5 font-mono text-[11px] leading-relaxed text-ink">
                {JSON.stringify(selected.metadata, null, 2)}
              </pre>
              <p className="mt-2 text-[11px] leading-relaxed text-faint">
                Credential-like keys (token, secret, password, api key, authorization, cookie) are replaced with
                <span className="font-mono"> &quot;[redacted]&quot;</span> before the entry is returned to the browser.
              </p>
            </div>
            <p className="font-mono text-[11px] text-faint">
              {selected.persistence === "log-only"
                ? "Written to redacted structured server logs by the dashboard audit hook while the backend audit endpoint is unavailable. It is not durably persisted and is not a substitute for backend audit storage."
                : "Served by the backend audit endpoint."}
            </p>
          </div>
        ) : null}
      </Drawer>
    </div>
  );
}
