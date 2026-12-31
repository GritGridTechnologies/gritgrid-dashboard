"use client";

import { useMemo, useState } from "react";
import { CalendarRange, Flag, FolderKanban, ListChecks } from "lucide-react";
import {
  Avatar,
  Badge,
  Button,
  Callout,
  Card,
  CardHeader,
  DetailList,
  PageHeader,
  PreviewBadge,
  PreviewFootnote,
  Progress,
  StatCard,
} from "@/components/ui/primitives";
import { FilterBar, SearchInput, SelectFilter } from "@/components/ui/data";
import { Drawer } from "@/components/ui/overlays";
import { EmptyState, StateView } from "@/components/ui/states";
import { can, guardAction, type Principal } from "@/lib/auth/permissions";
import type { Project, Task } from "@/lib/data/types";
import { milestoneTone, priorityTone, projectHealthTone, projectStatusTone, taskStatusTone } from "@/lib/ui/tones";
import { formatDate, titleCase } from "@/lib/utils";

const PROGRESS_TONE: Record<Project["health"], "success" | "warning" | "danger"> = {
  on_track: "success",
  watch: "warning",
  blocked: "danger",
};

export function ProjectsView({
  principal,
  projects,
  tasks,
}: {
  principal: Principal | null;
  projects: Project[];
  tasks: Task[];
}) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [healthFilter, setHealthFilter] = useState("all");
  const [ownerFilter, setOwnerFilter] = useState("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const ownerOptions = useMemo(
    () =>
      Array.from(new Map(projects.map((project) => [project.ownerId, project.ownerName])).entries()).map(([value, label]) => ({
        value,
        label,
      })),
    [projects],
  );

  const filtersActive = query.trim() !== "" || statusFilter !== "all" || healthFilter !== "all" || ownerFilter !== "all";
  const resetFilters = () => {
    setQuery("");
    setStatusFilter("all");
    setHealthFilter("all");
    setOwnerFilter("all");
  };

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return projects.filter((project) => {
      if (statusFilter !== "all" && project.status !== statusFilter) return false;
      if (healthFilter !== "all" && project.health !== healthFilter) return false;
      if (ownerFilter !== "all" && project.ownerId !== ownerFilter) return false;
      if (
        needle &&
        !`${project.code} ${project.name} ${project.summary} ${project.ownerName} ${project.tags.join(" ")}`
          .toLowerCase()
          .includes(needle)
      ) {
        return false;
      }
      return true;
    });
  }, [projects, query, statusFilter, healthFilter, ownerFilter]);

  const selected = selectedId ? (projects.find((project) => project.id === selectedId) ?? null) : null;
  const linkedTasks = useMemo(
    () => (selected ? tasks.filter((task) => task.projectId === selected.id) : []),
    [tasks, selected],
  );
  const manageGuard = guardAction(principal, "projects.manage", { apiBacked: false });
  const forbidden = principal !== null && !can(principal, "preview.read");
  const status = forbidden ? "forbidden" : projects.length === 0 ? "empty" : "ready";

  const activeCount = projects.filter((project) => project.status === "active").length;
  const onTrackCount = projects.filter((project) => project.health === "on_track").length;
  const watchCount = projects.filter((project) => project.health === "watch").length;
  const blockedCount = projects.filter((project) => project.health === "blocked").length;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Console / Projects"
        title="Project portfolio"
        description="Portfolio view of project status, progress, health, owners, milestones and linked tasks. Editing is disabled until a projects API is connected."
        meta={
          <>
            <PreviewBadge />
            <span className="text-xs text-muted">{projects.length} sample projects</span>
          </>
        }
        actions={
          <Button variant="primary" lockReason={manageGuard.reason ?? undefined}>
            New project
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Active projects" value={String(activeCount)} hint={`${projects.length} total in portfolio`} tone="primary" />
        <StatCard label="On track" value={String(onTrackCount)} hint="Healthy progress" tone="success" />
        <StatCard label="Watch" value={String(watchCount)} hint="Needs attention" tone="warning" />
        <StatCard label="Blocked" value={String(blockedCount)} hint="Blocked health flag" tone="danger" />
      </div>

      <StateView
        status={status}
        forbiddenDescription="Your role does not grant access to the project portfolio."
        emptyTitle="No projects yet"
        emptyDescription="Projects appear here once a projects API is connected."
      >
        <div className="space-y-3">
          <Card>
            <div className="p-0">
              <FilterBar onReset={resetFilters} showReset={filtersActive}>
                <SearchInput value={query} onChange={setQuery} label="Search projects" placeholder="Search code, name, owner or tag" />
                <SelectFilter
                  label="Filter by project status"
                  allLabel="All statuses"
                  value={statusFilter}
                  onChange={setStatusFilter}
                  options={["planning", "active", "on_hold", "completed"].map((value) => ({ value, label: titleCase(value) }))}
                />
                <SelectFilter
                  label="Filter by project health"
                  allLabel="All health"
                  value={healthFilter}
                  onChange={setHealthFilter}
                  options={["on_track", "watch", "blocked"].map((value) => ({ value, label: titleCase(value) }))}
                />
                <SelectFilter label="Filter by owner" allLabel="All owners" value={ownerFilter} onChange={setOwnerFilter} options={ownerOptions} />
              </FilterBar>
            </div>
          </Card>

          {filtered.length === 0 ? (
            <Card className="p-4 sm:p-5">
              <EmptyState
                title="No projects match these filters"
                description="Try a different status, health or owner, or reset the filters."
                icon={<FolderKanban aria-hidden="true" className="h-5 w-5" />}
              />
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {filtered.map((project) => {
                const doneMilestones = project.milestones.filter((milestone) => milestone.status === "done").length;
                const blockedMilestones = project.milestones.filter((milestone) => milestone.status === "blocked").length;
                return (
                  <Card key={project.id} as="article" className="flex flex-col">
                    <div className="flex items-start justify-between gap-3 px-4 pt-4">
                      <span className="font-mono text-[11px] text-faint">{project.code}</span>
                      <span className="flex flex-wrap justify-end gap-1.5">
                        <Badge tone={projectStatusTone(project.status)} dot>
                          {titleCase(project.status)}
                        </Badge>
                        <Badge tone={projectHealthTone(project.health)}>{titleCase(project.health)}</Badge>
                      </span>
                    </div>
                    <div className="flex flex-1 flex-col px-4 pt-2">
                      <h2 className="text-pretty text-base font-semibold leading-snug text-foreground">{project.name}</h2>
                      <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted">{project.summary}</p>

                      <div className="mt-4">
                        <div className="mb-1.5 flex items-center justify-between text-xs">
                          <span className="text-muted">Progress</span>
                          <span className="font-mono text-foreground">{project.progress}%</span>
                        </div>
                        <Progress value={project.progress} label={`${project.name} progress`} tone={PROGRESS_TONE[project.health]} />
                      </div>

                      <div className="mt-4 flex items-center justify-between text-xs text-muted">
                        <span className="flex items-center gap-1.5">
                          <Avatar name={project.ownerName} size="sm" />
                          {project.ownerName}
                        </span>
                        <span className="flex items-center gap-1 font-mono">
                          <CalendarRange aria-hidden="true" className="h-3.5 w-3.5 text-faint" />
                          {formatDate(project.targetDate)}
                        </span>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center gap-1.5">
                        <Badge tone="neutral">
                          {doneMilestones}/{project.milestones.length} milestones
                        </Badge>
                        {blockedMilestones > 0 ? <Badge tone="danger">{blockedMilestones} blocked milestone</Badge> : null}
                        {project.tags.map((tag) => (
                          <Badge key={tag} tone="neutral">
                            #{tag}
                          </Badge>
                        ))}
                      </div>
                    </div>
                    <div className="mt-4 border-t border-border px-4 py-3">
                      <Button variant="secondary" size="sm" onClick={() => setSelectedId(project.id)}>
                        Open project detail
                      </Button>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
          <PreviewFootnote>Preview data — sample project portfolio for layout only.</PreviewFootnote>
        </div>
      </StateView>

      <Drawer
        open={Boolean(selected)}
        onClose={() => setSelectedId(null)}
        eyebrow={selected ? `Project · ${selected.code}` : "Project"}
        title={selected ? selected.name : ""}
        subtitle={selected ? `Owned by ${selected.ownerName}` : undefined}
        size="lg"
        footer={
          selected ? (
            <div className="flex flex-wrap items-start gap-3">
              <Button variant="primary" lockReason={manageGuard.reason ?? undefined}>
                Edit project
              </Button>
              <Button variant="secondary" lockReason={manageGuard.reason ?? undefined}>
                Update milestones
              </Button>
            </div>
          ) : null
        }
      >
        {selected ? (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={projectStatusTone(selected.status)} dot>
                {titleCase(selected.status)}
              </Badge>
              <Badge tone={projectHealthTone(selected.health)}>{titleCase(selected.health)} health</Badge>
              {selected.tags.map((tag) => (
                <Badge key={tag} tone="neutral">
                  #{tag}
                </Badge>
              ))}
            </div>

            <Callout tone="neutral" title="Summary">
              {selected.summary}
            </Callout>

            <section aria-label="Project progress">
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <span className="eyebrow">Progress</span>
                <span className="font-mono text-foreground">{selected.progress}%</span>
              </div>
              <Progress value={selected.progress} label={`${selected.name} progress`} tone={PROGRESS_TONE[selected.health]} />
              <div className="mt-4">
                <DetailList
                  items={[
                    { label: "Owner", value: selected.ownerName },
                    { label: "Start", value: formatDate(selected.startDate) },
                    { label: "Target", value: formatDate(selected.targetDate) },
                    { label: "Status", value: titleCase(selected.status) },
                  ]}
                />
              </div>
            </section>

            <section aria-label="Milestones">
              <div className="mb-2 flex items-center justify-between">
                <p className="eyebrow flex items-center gap-1.5">
                  <Flag aria-hidden="true" className="h-3.5 w-3.5" />
                  Milestones
                </p>
                <Badge tone="neutral">{selected.milestones.length}</Badge>
              </div>
              <ul className="space-y-2">
                {selected.milestones.map((milestone) => (
                  <li
                    key={milestone.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface-2 px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="text-sm text-foreground">{milestone.name}</p>
                      <p className="font-mono text-[11px] text-faint">Due {formatDate(milestone.dueDate)}</p>
                    </div>
                    <Badge tone={milestoneTone(milestone.status)} dot>
                      {titleCase(milestone.status)}
                    </Badge>
                  </li>
                ))}
              </ul>
            </section>

            <section aria-label="Linked tasks">
              <div className="mb-2 flex items-center justify-between">
                <p className="eyebrow flex items-center gap-1.5">
                  <ListChecks aria-hidden="true" className="h-3.5 w-3.5" />
                  Linked tasks
                </p>
                <Badge tone="neutral">{linkedTasks.length}</Badge>
              </div>
              {linkedTasks.length === 0 ? (
                <p className="rounded-lg border border-dashed border-border-strong px-3.5 py-4 text-xs text-muted">
                  No tasks are linked to this project.
                </p>
              ) : (
                <ul className="space-y-2">
                  {linkedTasks.map((task) => (
                    <li
                      key={task.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface-2 px-3.5 py-2.5"
                    >
                      <div className="min-w-0">
                        <p className="text-sm text-foreground">{task.title}</p>
                        <p className="text-[11px] text-faint">
                          <span className="font-mono">{task.code}</span> · {task.assigneeName ?? "Unassigned"} · due{" "}
                          {task.dueDate ? formatDate(task.dueDate) : "—"}
                        </p>
                      </div>
                      <span className="flex flex-wrap gap-1.5">
                        <Badge tone={taskStatusTone(task.status)}>{titleCase(task.status)}</Badge>
                        <Badge tone={priorityTone(task.priority)}>{titleCase(task.priority)}</Badge>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <Callout tone="warning" title="Editing is disabled">
              {manageGuard.detail ?? "Project edits require an authenticated principal and a projects write API."}
            </Callout>

            <PreviewFootnote>Preview data — this project is a sample record.</PreviewFootnote>
          </>
        ) : null}
      </Drawer>
    </div>
  );
}
