"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { CalendarDays, Search, UserRound } from "lucide-react";
import type { Project } from "@/lib/domain/types";
import { PROJECT_STATUS_TONE } from "@/lib/ui/tones";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/form";
import { EmptyState } from "@/components/ui/states";
import { formatDate, titleCase } from "@/lib/utils";

export function ProjectsPortfolio({
  projects,
  taskCounts,
}: {
  projects: Project[];
  taskCounts: Record<string, { open: number; total: number }>;
}) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return projects
      .filter((p) => {
        if (status !== "all" && p.status !== status) return false;
        if (q && !`${p.code} ${p.name} ${p.client} ${p.ownerName}`.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => a.targetDate.localeCompare(b.targetDate));
  }, [projects, query, status]);

  const hasFilters = Boolean(query) || status !== "all";

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-4 sm:flex-row sm:items-center">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" aria-hidden="true" />
          <Input
            aria-label="Search projects"
            placeholder="Search project, code, client or owner…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select aria-label="Filter projects by status" value={status} onChange={(e) => setStatus(e.target.value)} className="sm:w-44">
          <option value="all">All statuses</option>
          <option value="planning">Planning</option>
          <option value="active">Active</option>
          <option value="at_risk">At risk</option>
          <option value="on_hold">On hold</option>
          <option value="completed">Completed</option>
        </Select>
        {hasFilters ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setQuery("");
              setStatus("all");
            }}
          >
            Clear
          </Button>
        ) : null}
      </div>

      <p className="text-xs text-faint" role="status">
        {filtered.length} of {projects.length} projects
      </p>

      {filtered.length === 0 ? (
        <EmptyState
          title="No projects match these filters"
          description="Try a different status or search term."
          action={
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setQuery("");
                setStatus("all");
              }}
            >
              Reset filters
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((p) => {
            const done = p.milestones.filter((m) => m.status === "done").length;
            const counts = taskCounts[p.id] ?? { open: 0, total: 0 };
            const overdue = p.milestones.some((m) => m.status === "overdue");
            return (
              <Link
                key={p.id}
                href={`/projects/${p.id}`}
                className="panel-sheen group flex flex-col rounded-xl border border-line bg-surface p-5 card-shadow transition-[transform,border-color,background-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-brand/40 hover:bg-surface-2/50 hover:shadow-glow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lavender focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-semibold text-faint">{p.code}</span>
                  <Badge tone={PROJECT_STATUS_TONE[p.status]}>{titleCase(p.status)}</Badge>
                </div>
                <h2 className="mt-2 text-balance text-base font-semibold leading-snug tracking-tight text-ink transition-colors group-hover:text-lavender">
                  {p.name}
                </h2>
                <p className="mt-1 text-xs text-muted">{p.client}</p>

                <div className="mt-4">
                  <div className="flex items-baseline justify-between text-xs">
                    <span className="font-medium text-muted">Progress</span>
                    <span className="font-mono font-semibold text-ink">{p.progress}%</span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-surface-2 ring-1 ring-inset ring-line">
                    <div
                      className={`h-full rounded-full ${p.status === "at_risk" ? "bg-danger" : "bg-gradient-to-r from-brand to-accent"}`}
                      style={{ width: `${p.progress}%` }}
                    />
                  </div>
                </div>

                <dl className="mt-4 grid grid-cols-2 gap-2 text-xs">
                  <div className="flex items-center gap-1.5 text-muted">
                    <UserRound className="h-3.5 w-3.5 shrink-0 text-faint" aria-hidden="true" />
                    <span className="truncate">{p.ownerName}</span>
                  </div>
                  <div className="flex items-center justify-end gap-1.5 text-muted">
                    <CalendarDays className="h-3.5 w-3.5 shrink-0 text-faint" aria-hidden="true" />
                    <span className="font-mono">{formatDate(p.targetDate)}</span>
                  </div>
                  <div className="text-muted">
                    Milestones: <span className="font-medium text-ink">{done}/{p.milestones.length}</span>
                    {overdue ? <span className="ml-1.5 text-danger">overdue</span> : null}
                  </div>
                  <div className="text-right text-muted">
                    Tasks: <span className="font-medium text-ink">{counts.open} open</span>
                  </div>
                </dl>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
