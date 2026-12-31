"use client";

import { useMemo, useState } from "react";
import { CalendarClock, ChevronRight, ListChecks, Plus, Trash2 } from "lucide-react";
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
  StatCard,
} from "@/components/ui/primitives";
import { DataTable, FilterBar, SearchInput, SegmentedControl, SelectFilter, Td, Th, Tr } from "@/components/ui/data";
import { ConfirmDialog, Drawer } from "@/components/ui/overlays";
import { EmptyState, StateView } from "@/components/ui/states";
import { can, guardAction, type Principal } from "@/lib/auth/permissions";
import type { Task, TaskStatus } from "@/lib/data/types";
import { priorityTone, taskStatusTone } from "@/lib/ui/tones";
import { cn, formatDate, formatDateTime, titleCase } from "@/lib/utils";

const COLUMNS: TaskStatus[] = ["backlog", "todo", "in_progress", "review", "blocked", "done"];
const DAY_MS = 24 * 60 * 60 * 1000;

const COLUMN_DOT: Record<TaskStatus, string> = {
  backlog: "bg-border-strong",
  todo: "bg-info",
  in_progress: "bg-primary",
  review: "bg-accent",
  blocked: "bg-danger",
  done: "bg-success",
};

export function TasksView({
  principal,
  tasks,
  projects,
  people,
  today,
}: {
  principal: Principal | null;
  tasks: Task[];
  projects: { id: string; name: string }[];
  people: { id: string; name: string }[];
  today: string;
}) {
  const [viewMode, setViewMode] = useState<"board" | "list">("board");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [assigneeFilter, setAssigneeFilter] = useState("all");
  const [dueFilter, setDueFilter] = useState("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteAcknowledged, setDeleteAcknowledged] = useState(false);

  const todayStart = new Date(`${today}T00:00:00+05:30`).getTime();
  const nextWeekEnd = todayStart + 7 * DAY_MS;

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return tasks.filter((task) => {
      if (statusFilter !== "all" && task.status !== statusFilter) return false;
      if (priorityFilter !== "all" && task.priority !== priorityFilter) return false;
      if (assigneeFilter === "unassigned") {
        if (task.assigneeId !== null) return false;
      } else if (assigneeFilter !== "all" && task.assigneeId !== assigneeFilter) {
        return false;
      }
      if (dueFilter !== "all") {
        if (dueFilter === "no_due" && task.dueDate) return false;
        if (dueFilter !== "no_due") {
          if (!task.dueDate) return false;
          const due = new Date(`${task.dueDate}T23:59:59+05:30`).getTime();
          if (dueFilter === "overdue" && (due >= todayStart || task.status === "done")) return false;
          if (dueFilter === "next_7" && (due < todayStart || due > nextWeekEnd)) return false;
        }
      }
      if (
        needle &&
        !`${task.code} ${task.title} ${task.description} ${task.projectName ?? ""} ${task.assigneeName ?? ""}`
          .toLowerCase()
          .includes(needle)
      ) {
        return false;
      }
      return true;
    });
  }, [tasks, query, statusFilter, priorityFilter, assigneeFilter, dueFilter, todayStart, nextWeekEnd]);

  const selected = selectedId ? (tasks.find((task) => task.id === selectedId) ?? null) : null;
  const manageGuard = guardAction(principal, "tasks.manage", { apiBacked: false });
  const deleteGuard = guardAction(principal, "tasks.delete", { apiBacked: false });
  const forbidden = principal !== null && !can(principal, "preview.read");
  const status = forbidden ? "forbidden" : tasks.length === 0 ? "empty" : "ready";

  const filtersActive =
    query.trim() !== "" || statusFilter !== "all" || priorityFilter !== "all" || assigneeFilter !== "all" || dueFilter !== "all";
  const resetFilters = () => {
    setQuery("");
    setStatusFilter("all");
    setPriorityFilter("all");
    setAssigneeFilter("all");
    setDueFilter("all");
  };

  const closeDrawer = () => {
    setSelectedId(null);
    setDeleteOpen(false);
    setDeleteAcknowledged(false);
  };

  const openDelete = () => {
    setDeleteAcknowledged(false);
    setDeleteOpen(true);
  };

  const overdueCount = tasks.filter(
    (task) => task.dueDate && task.status !== "done" && new Date(`${task.dueDate}T23:59:59+05:30`).getTime() < todayStart,
  ).length;
  const blockedCount = tasks.filter((task) => task.status === "blocked").length;
  const unassignedCount = tasks.filter((task) => !task.assigneeId && task.status !== "done").length;

  const columns = statusFilter === "all" ? COLUMNS : COLUMNS.filter((column) => column === statusFilter);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Console / Tasks"
        title="Tasks"
        description="Board and list views of tasks with status, priority, assignee and due-date filters. Create, edit, assign and status changes are disabled until a tasks API is connected."
        meta={
          <>
            <PreviewBadge />
            <span className="text-xs text-muted">{tasks.length} sample tasks</span>
          </>
        }
        actions={
          <Button
            variant="primary"
            lockReason={manageGuard.reason ?? undefined}
            icon={<Plus aria-hidden="true" className="h-4 w-4" />}
          >
            New task
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Open tasks" value={String(tasks.filter((task) => task.status !== "done").length)} hint={`${tasks.length} total`} tone="primary" />
        <StatCard label="Overdue" value={String(overdueCount)} hint={`Relative to ${formatDate(today)}`} tone="danger" />
        <StatCard label="Blocked" value={String(blockedCount)} hint="Waiting on something" tone="warning" />
        <StatCard label="Unassigned" value={String(unassignedCount)} hint="Open tasks without an owner" tone="info" />
      </div>

      <StateView
        status={status}
        forbiddenDescription="Your role does not grant access to tasks."
        emptyTitle="No tasks yet"
        emptyDescription="Tasks appear here once a tasks API is connected."
      >
        <Card>
          <div className="flex flex-col gap-3 px-4 pt-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <div>
              <h2 className="text-sm font-semibold text-foreground">Task workspace</h2>
              <p className="mt-1 text-xs text-muted">
                {viewMode === "board" ? "Board view grouped by status." : "List view sorted by due date."}
              </p>
            </div>
            <SegmentedControl
              label="Task view"
              value={viewMode}
              onChange={setViewMode}
              options={[
                { value: "board", label: "Board" },
                { value: "list", label: "List" },
              ]}
            />
          </div>
          <div className="mt-3" />
          <FilterBar onReset={resetFilters} showReset={filtersActive}>
            <SearchInput value={query} onChange={setQuery} label="Search tasks" placeholder="Search code, title or project" />
            <SelectFilter
              label="Filter by status"
              allLabel="All statuses"
              value={statusFilter}
              onChange={setStatusFilter}
              options={COLUMNS.map((value) => ({ value, label: titleCase(value) }))}
            />
            <SelectFilter
              label="Filter by priority"
              allLabel="All priorities"
              value={priorityFilter}
              onChange={setPriorityFilter}
              options={["urgent", "high", "medium", "low"].map((value) => ({ value, label: titleCase(value) }))}
            />
            <SelectFilter
              label="Filter by assignee"
              allLabel="All assignees"
              value={assigneeFilter}
              onChange={setAssigneeFilter}
              options={[{ value: "unassigned", label: "Unassigned" }, ...people.map((person) => ({ value: person.id, label: person.name }))]}
            />
            <SelectFilter
              label="Filter by due date"
              allLabel="Any due date"
              value={dueFilter}
              onChange={setDueFilter}
              options={[
                { value: "overdue", label: "Overdue" },
                { value: "next_7", label: "Due in next 7 days" },
                { value: "no_due", label: "No due date" },
              ]}
            />
          </FilterBar>

          {filtered.length === 0 ? (
            <div className="p-4 sm:p-5">
              <EmptyState
                title="No tasks match these filters"
                description="Try another status, priority, assignee or due-date filter, or reset them."
                icon={<ListChecks aria-hidden="true" className="h-5 w-5" />}
              />
            </div>
          ) : viewMode === "board" ? (
            <div className="overflow-x-auto scroll-thin p-4 sm:p-5">
              <div className="flex items-start gap-3" style={{ minWidth: columns.length * 276 }}>
                {columns.map((column) => {
                  const columnTasks = filtered.filter((task) => task.status === column);
                  return (
                    <section
                      key={column}
                      aria-label={`${titleCase(column)} column`}
                      className="w-[264px] shrink-0 rounded-xl border border-border bg-background/40"
                    >
                      <header className="flex items-center justify-between border-b border-border px-3 py-2.5">
                        <span className="flex items-center gap-2 text-xs font-semibold text-foreground">
                          <span aria-hidden="true" className={cn("h-2 w-2 rounded-full", COLUMN_DOT[column])} />
                          {titleCase(column)}
                        </span>
                        <span className="rounded-md border border-border-strong bg-surface-2 px-1.5 font-mono text-[11px] text-muted">
                          {columnTasks.length}
                        </span>
                      </header>
                      <ul className="space-y-2 p-2">
                        {columnTasks.length === 0 ? (
                          <li className="rounded-lg border border-dashed border-border-strong px-3 py-6 text-center text-[11px] text-faint">
                            No tasks in this column
                          </li>
                        ) : (
                          columnTasks.map((task) => (
                            <li key={task.id}>
                              <button
                                type="button"
                                onClick={() => setSelectedId(task.id)}
                                className="w-full rounded-lg border border-border bg-surface p-3 text-left transition-colors hover:border-border-strong hover:bg-surface-2"
                                aria-label={`Open task ${task.code}: ${task.title}`}
                              >
                                <span className="flex items-center justify-between gap-2">
                                  <span className="font-mono text-[10px] text-faint">{task.code}</span>
                                  <Badge tone={priorityTone(task.priority)}>{titleCase(task.priority)}</Badge>
                                </span>
                                <span className="mt-1.5 block text-pretty text-sm font-medium leading-snug text-foreground">
                                  {task.title}
                                </span>
                                <span className="mt-1 block truncate text-[11px] text-muted">
                                  {task.projectName ?? "No project"}
                                </span>
                                <span className="mt-2.5 flex items-center justify-between gap-2 text-[11px] text-muted">
                                  <span className="flex min-w-0 items-center gap-1.5">
                                    {task.assigneeName ? (
                                      <>
                                        <Avatar name={task.assigneeName} size="sm" />
                                        <span className="truncate">{task.assigneeName}</span>
                                      </>
                                    ) : (
                                      <span className="text-faint">Unassigned</span>
                                    )}
                                  </span>
                                  <span className="flex shrink-0 items-center gap-1 font-mono">
                                    <CalendarClock aria-hidden="true" className="h-3 w-3 text-faint" />
                                    {task.dueDate ? formatDate(task.dueDate).slice(0, 6) : "—"}
                                  </span>
                                </span>
                              </button>
                            </li>
                          ))
                        )}
                      </ul>
                    </section>
                  );
                })}
              </div>
            </div>
          ) : (
            <DataTable caption="Task list" minWidth={960}>
              <thead>
                <tr>
                  <Th>Task</Th>
                  <Th>Project</Th>
                  <Th>Status</Th>
                  <Th>Priority</Th>
                  <Th>Assignee</Th>
                  <Th>Due</Th>
                  <Th>Updated</Th>
                  <Th align="right">
                    <span className="sr-only">Open</span>
                  </Th>
                </tr>
              </thead>
              <tbody>
                {[...filtered]
                  .sort((a, b) => (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999"))
                  .map((task) => (
                    <Tr key={task.id}>
                      <Td className="max-w-[300px]">
                        <span className="block font-mono text-[11px] text-faint">{task.code}</span>
                        <span className="block truncate font-medium text-foreground" title={task.title}>
                          {task.title}
                        </span>
                      </Td>
                      <Td className="max-w-[180px] truncate text-muted">{task.projectName ?? "—"}</Td>
                      <Td>
                        <Badge tone={taskStatusTone(task.status)} dot>
                          {titleCase(task.status)}
                        </Badge>
                      </Td>
                      <Td>
                        <Badge tone={priorityTone(task.priority)}>{titleCase(task.priority)}</Badge>
                      </Td>
                      <Td className={task.assigneeName ? "text-foreground" : "text-faint"}>{task.assigneeName ?? "Unassigned"}</Td>
                      <Td className="whitespace-nowrap font-mono text-xs text-muted">{task.dueDate ? formatDate(task.dueDate) : "—"}</Td>
                      <Td className="whitespace-nowrap font-mono text-xs text-muted">{formatDateTime(task.updatedAt)}</Td>
                      <Td align="right">
                        <button
                          type="button"
                          onClick={() => setSelectedId(task.id)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border-strong bg-surface-2 text-muted transition-colors hover:bg-surface-3 hover:text-foreground"
                          aria-label={`Open task ${task.code}`}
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
        open={Boolean(selected) && !deleteOpen}
        onClose={closeDrawer}
        eyebrow={selected ? `Task · ${selected.code}` : "Task"}
        title={selected ? selected.title : ""}
        subtitle={selected ? `${selected.projectName ?? "No project"} · created by ${selected.createdBy}` : undefined}
        footer={
          selected ? (
            <div className="flex flex-wrap items-start gap-3">
              <Button variant="primary" lockReason={manageGuard.reason ?? undefined}>
                Save changes
              </Button>
              <Button variant="secondary" lockReason={manageGuard.reason ?? undefined}>
                Assign task
              </Button>
              <Button
                variant="danger"
                icon={<Trash2 aria-hidden="true" className="h-3.5 w-3.5" />}
                onClick={openDelete}
              >
                Delete task
              </Button>
            </div>
          ) : null
        }
      >
        {selected ? (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={taskStatusTone(selected.status)} dot>
                {titleCase(selected.status)}
              </Badge>
              <Badge tone={priorityTone(selected.priority)}>{titleCase(selected.priority)} priority</Badge>
            </div>

            <Callout tone="neutral" title="Description">
              {selected.description}
            </Callout>

            <section aria-label="Task details">
              <p className="eyebrow mb-3">Details</p>
              <DetailList
                items={[
                  { label: "Project", value: selected.projectName ?? "No project" },
                  { label: "Assignee", value: selected.assigneeName ?? "Unassigned" },
                  { label: "Due date", value: selected.dueDate ? formatDate(selected.dueDate) : "Not set" },
                  { label: "Created by", value: selected.createdBy },
                  { label: "Created", value: formatDateTime(selected.createdAt) },
                  { label: "Updated", value: formatDateTime(selected.updatedAt) },
                ]}
              />
            </section>

            <section aria-label="Task controls">
              <p className="eyebrow mb-2">Status &amp; assignment</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="task-status" className="mb-1 block text-xs text-muted">
                    Status
                  </label>
                  <select id="task-status" defaultValue={selected.status} disabled className="field-input">
                    {COLUMNS.map((column) => (
                      <option key={column} value={column}>
                        {titleCase(column)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="task-assignee" className="mb-1 block text-xs text-muted">
                    Assignee
                  </label>
                  <select id="task-assignee" defaultValue={selected.assigneeId ?? "unassigned"} disabled className="field-input">
                    <option value="unassigned">Unassigned</option>
                    {people.map((person) => (
                      <option key={person.id} value={person.id}>
                        {person.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="mt-2">
                <Callout tone="warning" title="Read-only in preview">
                  {manageGuard.detail ?? "Task changes require an authenticated principal and a tasks write API."}
                </Callout>
              </div>
            </section>

            <PreviewFootnote>Preview data — this task is a sample record.</PreviewFootnote>
          </>
        ) : null}
      </Drawer>

      <ConfirmDialog
        open={deleteOpen && Boolean(selected)}
        onClose={() => setDeleteOpen(false)}
        onConfirm={() => undefined}
        title={selected ? `Delete ${selected.code}?` : "Delete task?"}
        description="Destructive actions require explicit confirmation and a server-side permission check."
        tone="danger"
        confirmLabel="Delete task"
        confirmLockReason={deleteGuard.reason ?? undefined}
        cancelLabel="Keep task"
      >
        {selected ? (
          <>
            <p>
              This would permanently delete <span className="font-medium text-foreground">{selected.code}</span> —{" "}
              <span className="text-foreground">{selected.title}</span>. This action cannot be undone.
            </p>
            <label className="flex items-start gap-2.5 text-sm text-foreground">
              <input
                type="checkbox"
                checked={deleteAcknowledged}
                onChange={(event) => setDeleteAcknowledged(event.target.checked)}
                disabled={Boolean(deleteGuard.reason)}
                className="mt-0.5 h-4 w-4 accent-[var(--color-danger)]"
              />
              <span>I understand this action cannot be undone.</span>
            </label>
            <Callout tone="warning" title="Deletion is locked">
              {deleteGuard.detail ??
                "Deleting a task requires an authenticated principal with the tasks.delete capability and a connected tasks API."}{" "}
              Nothing will be deleted.
            </Callout>
          </>
        ) : null}
      </ConfirmDialog>
    </div>
  );
}
