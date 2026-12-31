"use client";

import { useMemo, useState } from "react";
import { ChevronRight, Download, History, ScrollText } from "lucide-react";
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
} from "@/components/ui/primitives";
import { DataTable, FilterBar, SearchInput, SelectFilter, Td, Th, Tr } from "@/components/ui/data";
import { Drawer } from "@/components/ui/overlays";
import { EmptyState, StateView } from "@/components/ui/states";
import { useSessionAttempts } from "@/components/shell/session-context";
import { can, guardAction, type Principal } from "@/lib/auth/permissions";
import type { AuditEntry } from "@/lib/data/types";
import { resultTone } from "@/lib/ui/tones";
import { formatDate, formatDateTime, titleCase, truncate } from "@/lib/utils";

export function AuditLogsView({ principal, entries }: { principal: Principal | null; entries: AuditEntry[] }) {
  const { attempts } = useSessionAttempts();
  const [query, setQuery] = useState("");
  const [moduleFilter, setModuleFilter] = useState("all");
  const [actorFilter, setActorFilter] = useState("all");
  const [resultFilter, setResultFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const sorted = useMemo(() => [...entries].sort((a, b) => b.at.localeCompare(a.at)), [entries]);

  const moduleOptions = useMemo(
    () => Array.from(new Set(sorted.map((entry) => entry.module))).sort().map((value) => ({ value, label: titleCase(value) })),
    [sorted],
  );
  const actorOptions = useMemo(
    () => Array.from(new Set(sorted.map((entry) => entry.actorName))).sort().map((value) => ({ value, label: value })),
    [sorted],
  );
  const dateOptions = useMemo(
    () =>
      Array.from(new Set(sorted.map((entry) => entry.at.slice(0, 10))))
        .sort((a, b) => b.localeCompare(a))
        .map((value) => ({ value, label: formatDate(value) })),
    [sorted],
  );

  const filtersActive =
    query.trim() !== "" || moduleFilter !== "all" || actorFilter !== "all" || resultFilter !== "all" || dateFilter !== "all";
  const resetFilters = () => {
    setQuery("");
    setModuleFilter("all");
    setActorFilter("all");
    setResultFilter("all");
    setDateFilter("all");
  };

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return sorted.filter((entry) => {
      if (moduleFilter !== "all" && entry.module !== moduleFilter) return false;
      if (actorFilter !== "all" && entry.actorName !== actorFilter) return false;
      if (resultFilter !== "all" && entry.result !== resultFilter) return false;
      if (dateFilter !== "all" && !entry.at.startsWith(dateFilter)) return false;
      if (
        needle &&
        !`${entry.id} ${entry.actorName} ${entry.action} ${entry.targetLabel} ${entry.targetId} ${entry.auditRef} ${entry.module}`
          .toLowerCase()
          .includes(needle)
      ) {
        return false;
      }
      return true;
    });
  }, [sorted, query, moduleFilter, actorFilter, resultFilter, dateFilter]);

  const selected = selectedId ? (entries.find((entry) => entry.id === selectedId) ?? null) : null;
  const exportGuard = guardAction(principal, "audit.export", { apiBacked: false });
  const forbidden = principal !== null && !can(principal, "audit.read");
  const status = forbidden ? "forbidden" : entries.length === 0 ? "empty" : "ready";

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Console / Audit Logs"
        title="Audit logs"
        description="Immutable-style audit trail of attempted and completed actions with actor, action, target, timestamp, result and before/after detail."
        meta={
          <>
            <PreviewBadge />
            <span className="text-xs text-muted">{entries.length} sample audit entries</span>
          </>
        }
        actions={
          <Button
            variant="primary"
            lockReason={exportGuard.reason ?? undefined}
            icon={<Download aria-hidden="true" className="h-4 w-4" />}
          >
            Export audit log
          </Button>
        }
      />

      <Callout tone="info" title="Audit trail integrity" icon={<ScrollText aria-hidden="true" className="h-4 w-4" />}>
        Audit entries are append-only once a durable audit store is connected. Export is disabled in preview because no
        export API exists; the trail below is labelled preview data.
      </Callout>

      <StateView
        status={status}
        forbiddenDescription="Your role does not grant the audit.read capability, so the audit trail is hidden."
        emptyTitle="No audit entries"
        emptyDescription="Audit entries appear here once a durable audit store is connected."
      >
        <Card>
          <CardHeader
            title="Audit trail"
            description="Search by actor, action, target or audit reference; filter by module, result and date."
            action={<Badge tone="neutral">{filtered.length} of {entries.length}</Badge>}
          />
          <div className="mt-3" />
          <FilterBar onReset={resetFilters} showReset={filtersActive}>
            <SearchInput value={query} onChange={setQuery} label="Search audit logs" placeholder="Search actor, action, target or reference" />
            <SelectFilter label="Filter by module" allLabel="All modules" value={moduleFilter} onChange={setModuleFilter} options={moduleOptions} />
            <SelectFilter label="Filter by actor" allLabel="All actors" value={actorFilter} onChange={setActorFilter} options={actorOptions} />
            <SelectFilter
              label="Filter by result"
              allLabel="All results"
              value={resultFilter}
              onChange={setResultFilter}
              options={["success", "denied", "failed", "pending"].map((value) => ({ value, label: titleCase(value) }))}
            />
            <SelectFilter label="Filter by date" allLabel="All dates" value={dateFilter} onChange={setDateFilter} options={dateOptions} />
          </FilterBar>

          {filtered.length === 0 ? (
            <div className="p-4 sm:p-5">
              <EmptyState
                title="No audit entries match these filters"
                description="Adjust the module, actor, result or date filters, or reset them."
                icon={<History aria-hidden="true" className="h-5 w-5" />}
              />
            </div>
          ) : (
            <DataTable caption="Audit trail entries" minWidth={1000}>
              <thead>
                <tr>
                  <Th>Timestamp</Th>
                  <Th>Actor</Th>
                  <Th>Action</Th>
                  <Th>Target</Th>
                  <Th>Module</Th>
                  <Th>Result</Th>
                  <Th>Audit ref</Th>
                  <Th align="right">
                    <span className="sr-only">Open</span>
                  </Th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((entry) => (
                  <Tr key={entry.id}>
                    <Td className="whitespace-nowrap font-mono text-xs text-muted">{formatDateTime(entry.at)}</Td>
                    <Td>
                      <span className="block text-sm text-foreground">{entry.actorName}</span>
                      <span className="block text-[11px] text-faint">{entry.actorRole}</span>
                    </Td>
                    <Td className="max-w-[200px]">
                      <span className="block truncate font-mono text-xs text-foreground" title={entry.action}>
                        {entry.action}
                      </span>
                    </Td>
                    <Td className="max-w-[200px]">
                      <span className="block truncate text-sm text-foreground" title={entry.targetLabel}>
                        {entry.targetLabel}
                      </span>
                      <span className="block truncate text-[11px] text-faint">
                        {entry.targetType} · {entry.targetId}
                      </span>
                    </Td>
                    <Td className="text-xs text-muted">{titleCase(entry.module)}</Td>
                    <Td>
                      <Badge tone={resultTone(entry.result)} dot>
                        {titleCase(entry.result)}
                      </Badge>
                    </Td>
                    <Td className="whitespace-nowrap font-mono text-xs text-muted">{entry.auditRef}</Td>
                    <Td align="right">
                      <button
                        type="button"
                        onClick={() => setSelectedId(entry.id)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border-strong bg-surface-2 text-muted transition-colors hover:bg-surface-3 hover:text-foreground"
                        aria-label={`Open audit entry ${entry.auditRef}`}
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

      {/* Session attempts from WhatsApp sends */}
      <Card>
        <CardHeader
          title="Guarded send attempts · this session"
          description="Every attempted WhatsApp send from this browser session, captured with the audit reference returned by the server route."
          action={<Badge tone="warning">Not persisted</Badge>}
        />
        {attempts.length === 0 ? (
          <div className="p-4 sm:p-5">
            <EmptyState
              title="No send attempts in this session"
              description="Attempt a guarded send from the WhatsApp module to see it recorded here with its audit reference. Session entries reset on reload."
              icon={<ScrollText aria-hidden="true" className="h-5 w-5" />}
            />
          </div>
        ) : (
          <ul className="mt-3 divide-y divide-border/70">
            {attempts.map((attempt) => (
              <li key={attempt.id} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-start sm:justify-between sm:px-5">
                <div className="min-w-0">
                  <p className="text-sm text-foreground">
                    <span className="font-mono text-xs text-muted">{attempt.threadId}</span> · {attempt.contactLabel}
                  </p>
                  <p className="mt-0.5 text-xs text-muted">{attempt.reason}</p>
                  <p className="mt-0.5 line-clamp-1 text-[11px] italic text-faint">
                    &ldquo;{truncate(attempt.messagePreview, 100)}&rdquo;
                  </p>
                </div>
                <div className="flex shrink-0 flex-col items-start gap-1 sm:items-end">
                  <Badge tone={resultTone(attempt.outcome === "sent" ? "success" : "denied")}>
                    {attempt.outcome === "sent" ? "Sent" : attempt.outcome === "denied" ? "Denied" : "Failed"}
                  </Badge>
                  <span className="font-mono text-[11px] text-faint">{formatDateTime(attempt.at)}</span>
                  <span className="font-mono text-[11px] text-muted">{attempt.auditId ?? "no audit id"}</span>
                </div>
              </li>
            ))}
          </ul>
        )}
        <PreviewFootnote>
          Session preview only — these entries are held in memory in this browser tab and are not written to a durable audit
          store. The server also emits a structured audit log line for each attempt.
        </PreviewFootnote>
      </Card>

      <Drawer
        open={Boolean(selected)}
        onClose={() => setSelectedId(null)}
        eyebrow={selected ? `Audit entry · ${selected.auditRef}` : "Audit entry"}
        title={selected ? selected.action : ""}
        subtitle={selected ? `${selected.actorName} · ${formatDateTime(selected.at)}` : undefined}
      >
        {selected ? (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={resultTone(selected.result)} dot>
                {titleCase(selected.result)}
              </Badge>
              <Badge tone="neutral">{titleCase(selected.module)}</Badge>
              <span className="font-mono text-[11px] text-faint">{selected.id}</span>
            </div>

            <section aria-label="Audit entry details">
              <p className="eyebrow mb-3">Entry</p>
              <DetailList
                items={[
                  { label: "Actor", value: `${selected.actorName} · ${selected.actorRole}` },
                  { label: "Timestamp", value: formatDateTime(selected.at) },
                  { label: "Action", value: <span className="font-mono text-xs">{selected.action}</span> },
                  { label: "Result", value: titleCase(selected.result) },
                  { label: "Target type", value: selected.targetType },
                  {
                    label: "Target",
                    value: (
                      <span>
                        {selected.targetLabel} <span className="font-mono text-xs text-muted">({selected.targetId})</span>
                      </span>
                    ),
                  },
                  { label: "Audit reference", value: <span className="font-mono text-xs">{selected.auditRef}</span> },
                ]}
              />
            </section>

            <section aria-label="Metadata">
              <p className="eyebrow mb-2">Metadata</p>
              {selected.metadata.length === 0 ? (
                <p className="text-xs text-muted">No additional metadata recorded.</p>
              ) : (
                <dl className="overflow-hidden rounded-lg border border-border">
                  {selected.metadata.map((item) => (
                    <div key={item.label} className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border px-3.5 py-2.5 last:border-0">
                      <dt className="text-xs text-muted">{item.label}</dt>
                      <dd className="break-words font-mono text-xs text-foreground">{item.value}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </section>

            {selected.before !== null || selected.after !== null ? (
              <section aria-label="Before and after values">
                <p className="eyebrow mb-2">Before / after</p>
                <div className="grid gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-2">
                  <div className="bg-danger/5 p-3.5">
                    <p className="eyebrow text-danger">Before</p>
                    <p className="mt-1.5 whitespace-pre-wrap break-words font-mono text-xs text-foreground">
                      {selected.before ?? "—"}
                    </p>
                  </div>
                  <div className="bg-success/5 p-3.5">
                    <p className="eyebrow text-success">After</p>
                    <p className="mt-1.5 whitespace-pre-wrap break-words font-mono text-xs text-foreground">
                      {selected.after ?? "—"}
                    </p>
                  </div>
                </div>
              </section>
            ) : null}

            <PreviewFootnote>Preview data — this audit entry is a sample record.</PreviewFootnote>
          </>
        ) : null}
      </Drawer>
    </div>
  );
}
