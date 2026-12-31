"use client";

import { useActionState, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, ChevronLeft, ChevronRight, KanbanSquare, Search, Table2 } from "lucide-react";
import type { Employee, Project, Task, TaskStatus } from "@/lib/domain/types";
import { updateTask } from "@/lib/actions/tasks";
import { PRIORITY_TONE, TASK_STATUS_LABEL, TASK_STATUS_TONE } from "@/lib/ui/tones";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, Field, Input, Select } from "@/components/ui/form";
import { Drawer } from "@/components/ui/overlay";
import { EmptyState, PermissionDenied } from "@/components/ui/states";
import { ActionFeedback } from "@/components/actions/action-feedback";
import { Table, TableWrap, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { cn, formatDate, titleCase } from "@/lib/utils";

type View = "table" | "board" | "calendar";
const STATUS_COLUMNS: TaskStatus[] = ["backlog", "todo", "in_progress", "review", "done"];
const PER_PAGE = 12;

function ymd(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function TasksWorkspace({
  tasks,
  employees,
  projects,
  initialView,
  initialOverdue,
  initialFocusId,
  today,
  canWrite,
  permissionMessage,
}: {
  tasks: Task[];
  employees: Pick<Employee, "id" | "name" | "department">[];
  projects: Pick<Project, "id" | "name">[];
  initialView: View;
  initialOverdue: boolean;
  initialFocusId: string | null;
  today: string;
  canWrite: boolean;
  permissionMessage: string;
}) {
  const [view, setView] = useState<View>(initialView);
  const [query, setQuery] = useState("");
  const [projectId, setProjectId] = useState("all");
  const [assigneeId, setAssigneeId] = useState("all");
  const [priority, setPriority] = useState("all");
  const [status, setStatus] = useState("all");
  const [overdueOnly, setOverdueOnly] = useState(initialOverdue);
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(initialFocusId);
  const [month, setMonth] = useState(() => {
    const d = new Date(`${today}T00:00:00`);
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });

  const isOverdue = (t: Task) => t.status !== "done" && t.dueDate.slice(0, 10) < today;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tasks.filter((t) => {
      if (projectId !== "all" && t.projectId !== projectId) return false;
      if (assigneeId === "unassigned" && t.assigneeId !== null) return false;
      if (assigneeId !== "all" && assigneeId !== "unassigned" && t.assigneeId !== assigneeId) return false;
      if (priority !== "all" && t.priority !== priority) return false;
      if (status !== "all" && t.status !== status) return false;
      if (overdueOnly && (t.status === "done" || t.dueDate.slice(0, 10) >= today)) return false;
      if (q && !`${t.key} ${t.title} ${t.projectName} ${t.assigneeName ?? ""} ${t.tags.join(" ")}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [tasks, query, projectId, assigneeId, priority, status, overdueOnly, today]);

  const selected = tasks.find((t) => t.id === selectedId) ?? null;

  const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const tableRows = filtered.slice((safePage - 1) * PER_PAGE, safePage * PER_PAGE);

  const hasFilters = Boolean(query) || projectId !== "all" || assigneeId !== "all" || priority !== "all" || status !== "all" || overdueOnly;
  const updateFilter = (apply: () => void) => {
    apply();
    setPage(1);
  };
  const reset = () => {
    setQuery("");
    setProjectId("all");
    setAssigneeId("all");
    setPriority("all");
    setStatus("all");
    setOverdueOnly(false);
    setPage(1);
  };

  // Calendar grid (Monday-first)
  const calendar = useMemo(() => {
    const first = new Date(month.getFullYear(), month.getMonth(), 1);
    const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    const offset = (first.getDay() + 6) % 7;
    const cells: { date: Date; inMonth: boolean }[] = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date(month.getFullYear(), month.getMonth(), 1 - offset + i);
      cells.push({ date: d, inMonth: d.getMonth() === month.getMonth() });
    }
    const byDay = new Map<string, Task[]>();
    for (const t of filtered) {
      const key = t.dueDate.slice(0, 10);
      const list = byDay.get(key) ?? [];
      list.push(t);
      byDay.set(key, list);
    }
    return { cells, byDay, daysInMonth };
  }, [month, filtered]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-4 xl:flex-row xl:flex-wrap xl:items-center">
        <div className="flex shrink-0 self-start rounded-lg border border-line bg-surface-2 p-1" role="tablist" aria-label="Task view">
          {(
            [
              { id: "table", label: "Table", icon: Table2 },
              { id: "board", label: "Board", icon: KanbanSquare },
              { id: "calendar", label: "Calendar", icon: CalendarDays },
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={view === id}
              onClick={() => setView(id)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lavender",
                view === id ? "bg-brand/20 text-lavender ring-1 ring-inset ring-brand/30" : "text-muted hover:bg-elevated hover:text-ink",
              )}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>

        <div className="relative min-w-48 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" aria-hidden="true" />
          <Input
            aria-label="Search tasks"
            placeholder="Search key, title, project or assignee…"
            value={query}
            onChange={(e) => updateFilter(() => setQuery(e.target.value))}
            className="pl-9"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <Select aria-label="Filter by project" value={projectId} onChange={(e) => updateFilter(() => setProjectId(e.target.value))} className="w-auto min-w-36">
            <option value="all">All projects</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </Select>
          <Select aria-label="Filter by assignee" value={assigneeId} onChange={(e) => updateFilter(() => setAssigneeId(e.target.value))} className="w-auto min-w-36">
            <option value="all">All assignees</option>
            <option value="unassigned">Unassigned</option>
            {employees.map((e) => (
              <option key={e.id} value={e.id}>{e.name}</option>
            ))}
          </Select>
          <Select aria-label="Filter by priority" value={priority} onChange={(e) => updateFilter(() => setPriority(e.target.value))} className="w-auto min-w-28">
            <option value="all">Any priority</option>
            <option value="urgent">Urgent</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </Select>
          {view === "table" ? (
            <Select aria-label="Filter by status" value={status} onChange={(e) => updateFilter(() => setStatus(e.target.value))} className="w-auto min-w-32">
              <option value="all">Any status</option>
              {STATUS_COLUMNS.map((s) => (
                <option key={s} value={s}>{TASK_STATUS_LABEL[s]}</option>
              ))}
            </Select>
          ) : null}
          <label className="inline-flex h-9.5 cursor-pointer items-center gap-2 rounded-lg border border-line bg-surface-2/70 px-3 text-xs font-medium text-ink transition-colors hover:border-line-strong">
            <input
              type="checkbox"
              checked={overdueOnly}
              onChange={(e) => updateFilter(() => setOverdueOnly(e.target.checked))}
              className="h-3.5 w-3.5 accent-[var(--color-brand)]"
            />
            Overdue only
          </label>
          {hasFilters ? <Button variant="ghost" size="sm" onClick={reset}>Clear</Button> : null}
        </div>
      </div>

      <p className="text-xs text-faint" role="status">
        {filtered.length} of {tasks.length} tasks
      </p>

      {filtered.length === 0 ? (
        <EmptyState
          title="No tasks match these filters"
          description="Try clearing a filter or searching for a different task key or title."
          action={<Button variant="secondary" size="sm" onClick={reset}>Reset filters</Button>}
        />
      ) : null}

      {view === "table" && filtered.length > 0 ? (
        <div className="overflow-hidden rounded-xl border border-line bg-surface card-shadow">
          <TableWrap>
            <Table>
              <THead>
                <TR className="hover:bg-transparent">
                  <TH>Key</TH>
                  <TH>Task</TH>
                  <TH>Project</TH>
                  <TH>Status</TH>
                  <TH>Priority</TH>
                  <TH>Assignee</TH>
                  <TH>Due</TH>
                </TR>
              </THead>
              <TBody>
                {tableRows.map((t) => (
                  <TR key={t.id}>
                    <TD className="whitespace-nowrap font-mono text-xs font-semibold text-ink">{t.key}</TD>
                    <TD className="w-64 max-w-64">
                      <div className="w-56 max-w-full overflow-hidden">
                        <button type="button" onClick={() => setSelectedId(t.id)} className="block w-full truncate rounded text-left font-medium text-accent hover:text-lavender hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lavender">
                          {t.title}
                        </button>
                      </div>
                    </TD>
                    <TD className="text-muted">{t.projectName}</TD>
                    <TD><Badge tone={TASK_STATUS_TONE[t.status]}>{TASK_STATUS_LABEL[t.status]}</Badge></TD>
                    <TD><Badge tone={PRIORITY_TONE[t.priority]}>{titleCase(t.priority)}</Badge></TD>
                    <TD className="text-muted">{t.assigneeName ?? "Unassigned"}</TD>
                    <TD className={cn("whitespace-nowrap font-mono text-xs", isOverdue(t) ? "font-semibold text-danger" : "text-muted")}>
                      {formatDate(t.dueDate)}
                      {isOverdue(t) ? " · overdue" : ""}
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
      ) : null}

      {view === "board" && filtered.length > 0 ? (
        <div className="scroll-thin flex gap-4 overflow-x-auto pb-2">
          {STATUS_COLUMNS.map((col) => {
            const items = filtered.filter((t) => t.status === col);
            return (
              <section key={col} aria-label={`${TASK_STATUS_LABEL[col]} tasks`} className="flex w-72 shrink-0 flex-col rounded-xl border border-line bg-surface-2/70">
                <header className="flex items-center justify-between border-b border-line px-3.5 py-2.5">
                  <span className="flex items-center gap-2 text-xs font-semibold text-ink">
                    <span className={cn("h-2 w-2 rounded-full", col === "done" ? "bg-success" : col === "review" ? "bg-warn" : col === "in_progress" ? "bg-progress" : "bg-line-strong")} aria-hidden="true" />
                    {TASK_STATUS_LABEL[col]}
                  </span>
                  <Badge tone="neutral">{items.length}</Badge>
                </header>
                <ul className="space-y-2 p-2.5">
                  {items.map((t) => (
                    <li key={t.id}>
                      <button
                        type="button"
                        onClick={() => setSelectedId(t.id)}
                        className="w-full rounded-lg border border-line bg-surface p-3 text-left card-shadow transition-[border-color,background-color,box-shadow] hover:border-brand/40 hover:bg-surface-2/60 hover:shadow-glow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lavender"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[10px] font-semibold text-faint">{t.key}</span>
                          <Badge tone={PRIORITY_TONE[t.priority]}>{titleCase(t.priority)}</Badge>
                        </div>
                        <p className="mt-1.5 text-sm font-medium leading-snug text-ink">{t.title}</p>
                        <p className="mt-1 text-xs text-muted">{t.projectName}</p>
                        <div className="mt-2.5 flex items-center justify-between gap-2">
                          <span className="flex items-center gap-1.5 text-[11px] text-muted">
                            {t.assigneeName ? <Avatar name={t.assigneeName} size="sm" /> : null}
                            <span className="max-w-28 truncate">{t.assigneeName ?? "Unassigned"}</span>
                          </span>
                          <span className={cn("font-mono text-[10px]", isOverdue(t) ? "font-semibold text-danger" : "text-faint")}>{formatDate(t.dueDate)}</span>
                        </div>
                      </button>
                    </li>
                  ))}
                  {items.length === 0 ? <li className="px-1 py-6 text-center text-xs text-faint">No tasks</li> : null}
                </ul>
              </section>
            );
          })}
        </div>
      ) : null}

      {view === "calendar" && filtered.length > 0 ? (
        <div className="overflow-hidden rounded-xl border border-line bg-surface card-shadow">
          <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
            <h2 className="text-sm font-semibold text-ink">
              {month.toLocaleString("en-IN", { month: "long", year: "numeric" })}
            </h2>
            <div className="flex items-center gap-2">
              <Button variant="secondary" size="sm" onClick={() => setMonth((m) => new Date(m.getFullYear(), m.getMonth() - 1, 1))} aria-label="Previous month">
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
              <Button variant="secondary" size="sm" onClick={() => { const d = new Date(`${today}T00:00:00`); setMonth(new Date(d.getFullYear(), d.getMonth(), 1)); }}>
                Today
              </Button>
              <Button variant="secondary" size="sm" onClick={() => setMonth((m) => new Date(m.getFullYear(), m.getMonth() + 1, 1))} aria-label="Next month">
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </div>
          </div>
          <div className="grid grid-cols-7 border-b border-line bg-surface-2 text-center text-[10px] font-semibold uppercase tracking-wide text-faint">
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
              <div key={d} className="px-1 py-2">{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {calendar.cells.map(({ date, inMonth }) => {
              const key = ymd(date);
              const dayTasks = calendar.byDay.get(key) ?? [];
              const isToday = key === today;
              return (
                <div
                  key={key}
                  className={cn(
                    "min-h-24 border-b border-r border-line p-1.5 last:border-r-0",
                    !inMonth && "bg-canvas/40",
                    isToday && "bg-brand/10",
                  )}
                >
                  <div className="flex items-center justify-between px-0.5">
                    <span className={cn("font-mono text-[11px]", inMonth ? "text-muted" : "text-faint/60", isToday && "font-semibold text-brand-strong")}>
                      {date.getDate()}
                    </span>
                    {dayTasks.length > 0 ? <span className="font-mono text-[10px] text-faint">{dayTasks.length}</span> : null}
                  </div>
                  <ul className="mt-1 space-y-1">
                    {dayTasks.slice(0, 2).map((t) => (
                      <li key={t.id}>
                        <button
                          type="button"
                          onClick={() => setSelectedId(t.id)}
                          title={`${t.key} · ${t.title}`}
                          className={cn(
                            "w-full truncate rounded px-1.5 py-0.5 text-left text-[10px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lavender",
                            t.priority === "urgent"
                              ? "bg-danger-soft text-danger hover:bg-danger/15"
                              : t.status === "done"
                                ? "bg-elevated/60 text-faint line-through"
                                : "bg-brand/12 text-lavender hover:bg-brand/20",
                          )}
                        >
                          {t.title}
                        </button>
                      </li>
                    ))}
                    {dayTasks.length > 2 ? <li className="px-1.5 text-[10px] text-faint">+{dayTasks.length - 2} more</li> : null}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>
      ) : null}

      <Drawer
        open={selected !== null}
        onClose={() => setSelectedId(null)}
        title={selected ? selected.title : "Task"}
        description={selected ? `${selected.key} · ${selected.projectName}` : undefined}
      >
        {selected ? (
          <div className="space-y-5">
            <div className="flex flex-wrap gap-1.5">
              <Badge tone={TASK_STATUS_TONE[selected.status]}>{TASK_STATUS_LABEL[selected.status]}</Badge>
              <Badge tone={PRIORITY_TONE[selected.priority]}>{titleCase(selected.priority)} priority</Badge>
              {isOverdue(selected) ? <Badge tone="danger">Overdue</Badge> : null}
              {selected.tags.map((t) => (
                <Badge key={t} tone="outline">{t}</Badge>
              ))}
            </div>
            <p className="text-sm leading-relaxed text-muted">{selected.description}</p>
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-lg border border-line bg-surface-2 p-3">
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-faint">Assignee</dt>
                <dd className="mt-1 text-ink">{selected.assigneeName ?? "Unassigned"}</dd>
              </div>
              <div className="rounded-lg border border-line bg-surface-2 p-3">
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-faint">Due date</dt>
                <dd className="mt-1 font-mono text-xs text-ink">{formatDate(selected.dueDate)}</dd>
              </div>
            </dl>

            <div className="border-t border-line pt-4">
              <p className="mb-3 text-sm font-semibold text-ink">Edit task</p>
              <TaskEditForm
                key={`${selected.id}-${selected.status}-${selected.priority}-${selected.dueDate}`}
                task={selected}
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

function TaskEditForm({
  task,
  employees,
  canWrite,
  permissionMessage,
}: {
  task: Task;
  employees: Pick<Employee, "id" | "name" | "department">[];
  canWrite: boolean;
  permissionMessage: string;
}) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(updateTask, null);

  useEffect(() => {
    if (state?.ok) router.refresh();
  }, [state, router]);

  const errors = state && !state.ok ? state.fieldErrors ?? {} : {};

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="taskId" value={task.id} />
      {!canWrite ? <PermissionDenied title="Task changes are locked" description={permissionMessage} /> : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Status" htmlFor={`task-status-${task.id}`} required error={errors.status}>
          <Select id={`task-status-${task.id}`} name="status" defaultValue={task.status}>
            {STATUS_COLUMNS.map((s) => (
              <option key={s} value={s}>{TASK_STATUS_LABEL[s]}</option>
            ))}
          </Select>
        </Field>
        <Field label="Priority" htmlFor={`task-priority-${task.id}`} required error={errors.priority}>
          <Select id={`task-priority-${task.id}`} name="priority" defaultValue={task.priority}>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="urgent">Urgent</option>
          </Select>
        </Field>
        <Field label="Assignee" htmlFor={`task-assignee-${task.id}`} error={errors.assigneeId}>
          <Select id={`task-assignee-${task.id}`} name="assigneeId" defaultValue={task.assigneeId ?? ""}>
            <option value="">Unassigned</option>
            {employees.map((e) => (
              <option key={e.id} value={e.id}>{e.name} — {e.department}</option>
            ))}
          </Select>
        </Field>
        <Field label="Due date" htmlFor={`task-due-${task.id}`} required error={errors.dueDate}>
          <Input id={`task-due-${task.id}`} name="dueDate" type="date" defaultValue={task.dueDate.slice(0, 10)} required />
        </Field>
      </div>

      <ActionFeedback result={state} />

      <Button type="submit" variant="primary" disabled={pending || !canWrite} className="w-full">
        {pending ? "Saving…" : "Save task changes"}
      </Button>
    </form>
  );
}
