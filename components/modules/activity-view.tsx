"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronRight, History } from "lucide-react";
import {
  Badge,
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
import { NAV_ITEMS } from "@/lib/nav";
import { can, type Principal } from "@/lib/auth/permissions";
import type { ActivityEvent } from "@/lib/data/types";
import { resultTone } from "@/lib/ui/tones";
import { formatDate, formatDateTime, titleCase } from "@/lib/utils";

function moduleLabel(id: string): string {
  return NAV_ITEMS.find((item) => item.id === id)?.label ?? titleCase(id);
}

export function ActivityView({ principal, events }: { principal: Principal | null; events: ActivityEvent[] }) {
  const [query, setQuery] = useState("");
  const [moduleFilter, setModuleFilter] = useState("all");
  const [actorFilter, setActorFilter] = useState("all");
  const [actionFilter, setActionFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const sorted = useMemo(() => [...events].sort((a, b) => b.at.localeCompare(a.at)), [events]);

  const moduleOptions = useMemo(
    () =>
      Array.from(new Set(sorted.map((event) => event.module)))
        .sort()
        .map((value) => ({ value, label: moduleLabel(value) })),
    [sorted],
  );
  const actorOptions = useMemo(
    () =>
      Array.from(new Set(sorted.map((event) => event.actorName)))
        .sort()
        .map((value) => ({ value, label: value })),
    [sorted],
  );
  const actionOptions = useMemo(
    () =>
      Array.from(new Set(sorted.map((event) => event.action)))
        .sort()
        .map((value) => ({ value, label: value })),
    [sorted],
  );
  const dateOptions = useMemo(
    () =>
      Array.from(new Set(sorted.map((event) => event.at.slice(0, 10))))
        .sort((a, b) => b.localeCompare(a))
        .map((value) => ({ value, label: formatDate(value) })),
    [sorted],
  );

  const filtersActive =
    query.trim() !== "" || moduleFilter !== "all" || actorFilter !== "all" || actionFilter !== "all" || dateFilter !== "all";

  const resetFilters = () => {
    setQuery("");
    setModuleFilter("all");
    setActorFilter("all");
    setActionFilter("all");
    setDateFilter("all");
  };

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return sorted.filter((event) => {
      if (moduleFilter !== "all" && event.module !== moduleFilter) return false;
      if (actorFilter !== "all" && event.actorName !== actorFilter) return false;
      if (actionFilter !== "all" && event.action !== actionFilter) return false;
      if (dateFilter !== "all" && !event.at.startsWith(dateFilter)) return false;
      if (
        needle &&
        !`${event.actorName} ${event.actorRole} ${event.action} ${event.targetLabel} ${event.summary} ${event.auditRef ?? ""}`
          .toLowerCase()
          .includes(needle)
      ) {
        return false;
      }
      return true;
    });
  }, [sorted, query, moduleFilter, actorFilter, actionFilter, dateFilter]);

  const selected = selectedId ? (events.find((event) => event.id === selectedId) ?? null) : null;
  const forbidden = principal !== null && !can(principal, "preview.read");
  const status = forbidden ? "forbidden" : events.length === 0 ? "empty" : "ready";

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Console / Company Activity"
        title="Company activity"
        description="Chronological event feed across every module with actor, action, result, linked record and audit reference."
        meta={
          <>
            <PreviewBadge />
            <span className="text-xs text-muted">{events.length} sample events</span>
          </>
        }
      />

      <StateView
        status={status}
        forbiddenDescription="Your role does not grant access to the activity feed."
        emptyTitle="No activity yet"
        emptyDescription="Activity events appear here once modules emit audit-referenced events."
      >
        <Card>
          <CardHeader
            title="Activity feed"
            description="Filters apply across module, actor, action and date."
            action={
              <Badge tone="neutral">
                {filtered.length} of {events.length}
              </Badge>
            }
          />
          <div className="mt-3" />
          <FilterBar onReset={resetFilters} showReset={filtersActive}>
            <SearchInput
              value={query}
              onChange={setQuery}
              label="Search activity"
              placeholder="Search actor, action, target or audit ref"
            />
            <SelectFilter label="Filter by module" allLabel="All modules" value={moduleFilter} onChange={setModuleFilter} options={moduleOptions} />
            <SelectFilter label="Filter by actor" allLabel="All actors" value={actorFilter} onChange={setActorFilter} options={actorOptions} />
            <SelectFilter label="Filter by action" allLabel="All actions" value={actionFilter} onChange={setActionFilter} options={actionOptions} />
            <SelectFilter label="Filter by date" allLabel="All dates" value={dateFilter} onChange={setDateFilter} options={dateOptions} />
          </FilterBar>

          {filtered.length === 0 ? (
            <div className="p-4 sm:p-5">
              <EmptyState
                title="No activity matches these filters"
                description="Try a different actor, module or date range, or reset the filters."
                icon={<History aria-hidden="true" className="h-5 w-5" />}
              />
            </div>
          ) : (
            <DataTable caption="Company activity events" minWidth={920}>
              <thead>
                <tr>
                  <Th>When</Th>
                  <Th>Module</Th>
                  <Th>Actor</Th>
                  <Th>Action</Th>
                  <Th>Linked record</Th>
                  <Th>Result</Th>
                  <Th>Audit ref</Th>
                  <Th align="right">
                    <span className="sr-only">Open</span>
                  </Th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((event) => (
                  <Tr key={event.id}>
                    <Td className="whitespace-nowrap font-mono text-xs text-muted">{formatDateTime(event.at)}</Td>
                    <Td>
                      <Badge tone="neutral">{moduleLabel(event.module)}</Badge>
                    </Td>
                    <Td>
                      <span className="block text-sm text-foreground">{event.actorName}</span>
                      <span className="block text-[11px] text-faint">{event.actorRole}</span>
                    </Td>
                    <Td className="max-w-[220px]">
                      <span className="block truncate text-sm text-foreground" title={event.action}>
                        {event.action}
                      </span>
                    </Td>
                    <Td className="max-w-[220px]">
                      <span className="block truncate text-sm text-foreground" title={event.targetLabel}>
                        {event.targetLabel}
                      </span>
                      <span className="block text-[11px] text-faint">
                        {event.targetType} · {event.targetId}
                      </span>
                    </Td>
                    <Td>
                      <Badge tone={resultTone(event.result)} dot>
                        {titleCase(event.result)}
                      </Badge>
                    </Td>
                    <Td className="whitespace-nowrap font-mono text-xs text-muted">{event.auditRef ?? "—"}</Td>
                    <Td align="right">
                      <button
                        type="button"
                        onClick={() => setSelectedId(event.id)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border-strong bg-surface-2 text-muted transition-colors hover:bg-surface-3 hover:text-foreground"
                        aria-label={`Open activity: ${event.action} by ${event.actorName}`}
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
        eyebrow="Activity event"
        title={selected ? selected.action : ""}
        subtitle={selected ? `${selected.actorName} · ${formatDateTime(selected.at)}` : undefined}
        footer={
          selected ? (
            <div className="flex flex-wrap gap-2">
              <Link
                href={`/${selected.module === "system-health" ? "system-health" : selected.module === "audit-logs" ? "audit-logs" : selected.module}`}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border-strong bg-surface-2 px-3.5 text-sm font-medium text-foreground transition-colors hover:bg-surface-3"
              >
                Open {moduleLabel(selected.module)}
                <ChevronRight aria-hidden="true" className="h-4 w-4" />
              </Link>
              <Link
                href="/audit-logs"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-transparent px-3.5 text-sm font-medium text-primary transition-colors hover:bg-primary/10"
              >
                Audit logs
              </Link>
            </div>
          ) : null
        }
      >
        {selected ? (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={resultTone(selected.result)} dot>
                {titleCase(selected.result)}
              </Badge>
              <Badge tone="neutral">{moduleLabel(selected.module)}</Badge>
            </div>
            <Callout tone="neutral" title="Summary">
              {selected.summary}
            </Callout>
            <section aria-label="Event details">
              <p className="eyebrow mb-3">Details</p>
              <DetailList
                items={[
                  { label: "Actor", value: `${selected.actorName} · ${selected.actorRole}` },
                  { label: "Timestamp", value: formatDateTime(selected.at) },
                  { label: "Action", value: <span className="font-mono text-xs">{selected.action}</span> },
                  { label: "Result", value: titleCase(selected.result) },
                  { label: "Linked record type", value: selected.targetType },
                  {
                    label: "Linked record",
                    value: (
                      <span>
                        {selected.targetLabel}{" "}
                        <span className="font-mono text-xs text-muted">({selected.targetId})</span>
                      </span>
                    ),
                  },
                  {
                    label: "Audit reference",
                    value: (
                      <span className="font-mono text-xs">{selected.auditRef ?? "Not recorded"}</span>
                    ),
                  },
                ]}
              />
            </section>
            <PreviewFootnote>Preview data — this event is a sample record, not a live audit trail entry.</PreviewFootnote>
          </>
        ) : null}
      </Drawer>
    </div>
  );
}
