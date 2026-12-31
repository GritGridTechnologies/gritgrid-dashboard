"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import type { ActivityEvent } from "@/lib/domain/types";
import { ACTIVITY_STATUS_TONE } from "@/lib/ui/tones";
import { Badge, StatusDot } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Drawer } from "@/components/ui/overlay";
import { EmptyState } from "@/components/ui/states";
import { Input, Select } from "@/components/ui/form";
import { formatDate, formatDateTime, formatTime, titleCase } from "@/lib/utils";

const PAGE_SIZE = 15;

export function ActivityTimeline({ events }: { events: ActivityEvent[] }) {
  const [query, setQuery] = useState("");
  const [moduleFilter, setModuleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [actorFilter, setActorFilter] = useState("all");
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [selected, setSelected] = useState<ActivityEvent | null>(null);

  const modules = useMemo(() => [...new Set(events.map((e) => e.module))].sort(), [events]);
  const actors = useMemo(() => [...new Set(events.map((e) => e.actorName))].sort(), [events]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return events.filter((e) => {
      if (moduleFilter !== "all" && e.module !== moduleFilter) return false;
      if (statusFilter !== "all" && e.status !== statusFilter) return false;
      if (actorFilter !== "all" && e.actorName !== actorFilter) return false;
      if (q && !`${e.actorName} ${e.action} ${e.detail} ${e.entity} ${e.module}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [events, query, moduleFilter, statusFilter, actorFilter]);

  const shown = filtered.slice(0, visible);

  const grouped = useMemo(() => {
    const map = new Map<string, ActivityEvent[]>();
    for (const e of shown) {
      const key = e.timestamp.slice(0, 10);
      const list = map.get(key) ?? [];
      list.push(e);
      map.set(key, list);
    }
    return [...map.entries()];
  }, [shown]);

  const resetFilters = () => {
    setQuery("");
    setModuleFilter("all");
    setStatusFilter("all");
    setActorFilter("all");
    setVisible(PAGE_SIZE);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-4 sm:flex-row sm:flex-wrap sm:items-center">
        <div className="relative min-w-0 flex-1 sm:min-w-56">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" aria-hidden="true" />
          <Input
            aria-label="Search activity"
            placeholder="Search actor, action or detail…"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setVisible(PAGE_SIZE);
            }}
            className="pl-9"
          />
        </div>
        <Select aria-label="Filter by module" value={moduleFilter} onChange={(e) => setModuleFilter(e.target.value)} className="sm:w-44">
          <option value="all">All modules</option>
          {modules.map((m) => (
            <option key={m} value={m}>{m}</option>
          ))}
        </Select>
        <Select aria-label="Filter by status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="sm:w-40">
          <option value="all">All statuses</option>
          <option value="success">Success</option>
          <option value="info">Info</option>
          <option value="warning">Warning</option>
          <option value="error">Error</option>
        </Select>
        <Select aria-label="Filter by actor" value={actorFilter} onChange={(e) => setActorFilter(e.target.value)} className="sm:w-48">
          <option value="all">All actors</option>
          {actors.map((a) => (
            <option key={a} value={a}>{a}</option>
          ))}
        </Select>
        {(query || moduleFilter !== "all" || statusFilter !== "all" || actorFilter !== "all") ? (
          <Button variant="ghost" size="sm" onClick={resetFilters}>
            Clear
          </Button>
        ) : null}
      </div>

      <p className="text-xs text-faint" role="status">
        Showing {shown.length} of {filtered.length} events{filtered.length !== events.length ? ` (${events.length} total)` : ""}
      </p>

      {filtered.length === 0 ? (
        <EmptyState
          title="No activity matches these filters"
          description="Try a different module, status or search term to find the event you are looking for."
          action={<Button variant="secondary" size="sm" onClick={resetFilters}>Reset filters</Button>}
        />
      ) : (
        <div className="space-y-6">
          {grouped.map(([day, dayEvents]) => (
            <section key={day} aria-label={`Activity on ${day}`}>
              <h2 className="mb-2 text-xs font-semibold uppercase tracking-[0.12em] text-faint">{formatDate(day)}</h2>
              <ol className="relative space-y-2 border-l border-line pl-4 sm:pl-6">
                {dayEvents.map((event) => (
                  <li key={event.id} className="relative">
                    <span className="absolute -left-[1.42rem] top-4 flex h-3 w-3 items-center justify-center rounded-full bg-surface ring-4 ring-canvas sm:-left-[1.92rem]">
                      <StatusDot tone={ACTIVITY_STATUS_TONE[event.status]} />
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelected(event)}
                      className="w-full rounded-xl border border-line bg-surface px-4 py-3 text-left card-shadow transition-colors hover:border-line-strong hover:bg-surface-2/60"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm text-ink">
                            <span className="font-semibold">{event.actorName}</span>
                            <span className="text-muted"> · {titleCase(event.action)}</span>
                          </p>
                          <p className="mt-1 text-xs leading-relaxed text-muted">{event.detail}</p>
                        </div>
                        <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                          <Badge tone="outline">{event.module}</Badge>
                          <Badge tone={ACTIVITY_STATUS_TONE[event.status]}>{event.status}</Badge>
                        </div>
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-faint">
                        <span className="font-mono">{formatTime(event.timestamp)} IST</span>
                        <span className="font-mono">{event.entity}</span>
                        <span>{event.actorRole}</span>
                      </div>
                    </button>
                  </li>
                ))}
              </ol>
            </section>
          ))}
          {filtered.length > visible ? (
            <div className="flex justify-center">
              <Button variant="secondary" onClick={() => setVisible((v) => v + PAGE_SIZE)}>
                Load more events
              </Button>
            </div>
          ) : null}
        </div>
      )}

      <Drawer
        open={selected !== null}
        onClose={() => setSelected(null)}
        title="Activity detail"
        description={selected ? `${selected.module} · ${formatDateTime(selected.timestamp)} IST` : undefined}
      >
        {selected ? (
          <dl className="space-y-4 text-sm">
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-faint">Action</dt>
              <dd className="mt-1 font-mono text-xs text-ink">{selected.action}</dd>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-faint">Actor</dt>
                <dd className="mt-1 text-ink">{selected.actorName}</dd>
                <dd className="text-xs text-muted">{selected.actorRole}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-faint">Result</dt>
                <dd className="mt-1">
                  <Badge tone={ACTIVITY_STATUS_TONE[selected.status]}>{selected.status}</Badge>
                </dd>
              </div>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-faint">Entity</dt>
              <dd className="mt-1 font-mono text-xs text-ink">{selected.entity}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-faint">Detail</dt>
              <dd className="mt-1 rounded-lg border border-line bg-surface-2 px-3 py-2.5 leading-relaxed text-ink">{selected.detail}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-faint">Event ID</dt>
              <dd className="mt-1 font-mono text-xs text-faint">{selected.id}</dd>
            </div>
          </dl>
        ) : null}
      </Drawer>
    </div>
  );
}
