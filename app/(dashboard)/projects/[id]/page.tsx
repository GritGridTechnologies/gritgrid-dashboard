import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarDays, CheckCircle2, Circle, Clock3, ListChecks, UserRound } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DataSourceBadge, PreviewNotice } from "@/components/ui/data-source";
import { Table, TableWrap, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { getProjects, getTasks } from "@/lib/services/modules";
import { ENDPOINTS } from "@/lib/backend/endpoints";
import { PROJECT_STATUS_TONE, TASK_STATUS_LABEL, TASK_STATUS_TONE, PRIORITY_TONE } from "@/lib/ui/tones";
import { formatDate, titleCase } from "@/lib/utils";
import { requireDashboardSession } from "@/lib/auth/guards";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const projects = await getProjects();
  const project = projects.data.find((p) => p.id === id);
  return { title: project ? project.name : "Project" };
}

const MILESTONE_META = {
  done: { tone: "success", label: "Done", icon: CheckCircle2 },
  in_progress: { tone: "progress", label: "In progress", icon: Clock3 },
  pending: { tone: "outline", label: "Pending", icon: Circle },
  overdue: { tone: "danger", label: "Overdue", icon: Circle },
} as const;

export default async function ProjectDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireDashboardSession();
  const { id } = await params;
  const [projects, tasks] = await Promise.all([getProjects(), getTasks()]);
  const project = projects.data.find((p) => p.id === id);
  if (!project) notFound();

  const linked = tasks.data.filter((t) => t.projectId === project.id);
  const openTasks = linked.filter((t) => t.status !== "done");
  const doneMilestones = project.milestones.filter((m) => m.status === "done").length;

  return (
    <div className="space-y-6">
      <Link href="/projects" className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-ink">
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        Back to Projects
      </Link>

      <PageHeader
        eyebrow={project.code}
        title={project.name}
        description={project.description}
        badge={
          <>
            <Badge tone={PROJECT_STATUS_TONE[project.status]}>{titleCase(project.status)}</Badge>
            <DataSourceBadge source={projects.source} reason={projects.reason} />
          </>
        }
      />

      {projects.source === "preview" ? (
        <PreviewNotice reason={projects.reason} endpoint={ENDPOINTS.projects} checkedAt={projects.checkedAt} />
      ) : null}

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Delivery overview" description={`Client: ${project.client}`} />
          <CardContent className="space-y-5">
            <div>
              <div className="flex items-baseline justify-between">
                <span className="text-sm text-muted">Overall progress</span>
                <span className="font-mono text-2xl font-semibold text-ink">{project.progress}%</span>
              </div>
              <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-surface-2 ring-1 ring-inset ring-line">
                <div
                  className={`h-full rounded-full ${project.status === "at_risk" ? "bg-danger" : "bg-gradient-to-r from-brand to-accent"}`}
                  style={{ width: `${project.progress}%` }}
                />
              </div>
            </div>
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <div className="rounded-lg border border-line bg-surface-2 p-3">
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-faint">Owner</dt>
                <dd className="mt-1 flex items-center gap-2 text-ink">
                  <UserRound className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
                  {project.ownerId ? (
                    <Link href={`/employees/${project.ownerId}`} className="font-medium text-accent hover:text-lavender hover:underline">
                      {project.ownerName}
                    </Link>
                  ) : (
                    project.ownerName || "Unassigned"
                  )}
                </dd>
              </div>
              <div className="rounded-lg border border-line bg-surface-2 p-3">
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-faint">Target date</dt>
                <dd className="mt-1 flex items-center gap-2 font-mono text-xs text-ink">
                  <CalendarDays className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
                  {formatDate(project.targetDate)}
                </dd>
              </div>
              <div className="rounded-lg border border-line bg-surface-2 p-3">
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-faint">Start date</dt>
                <dd className="mt-1 font-mono text-xs text-ink">{formatDate(project.startDate)}</dd>
              </div>
              <div className="rounded-lg border border-line bg-surface-2 p-3">
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-faint">Milestones complete</dt>
                <dd className="mt-1 font-mono text-xs text-ink">{doneMilestones} of {project.milestones.length}</dd>
              </div>
            </dl>
          </CardContent>
        </Card>

        <Card>
          <CardHeader title="Milestones" description="Delivery checkpoints in date order." />
          <CardContent>
            <ol className="relative space-y-4 border-l border-line pl-5">
              {project.milestones.map((m) => {
                const meta = MILESTONE_META[m.status];
                const Icon = meta.icon;
                return (
                  <li key={m.id} className="relative">
                    <span className="absolute -left-[1.78rem] top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-surface">
                      <Icon className={`h-4 w-4 ${m.status === "done" ? "text-success" : m.status === "overdue" ? "text-danger" : m.status === "in_progress" ? "text-progress" : "text-faint"}`} aria-hidden="true" />
                    </span>
                    <p className="text-sm font-medium text-ink">{m.name}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <Badge tone={meta.tone}>{meta.label}</Badge>
                      <span className="font-mono text-[11px] text-faint">{formatDate(m.dueDate)}</span>
                    </div>
                  </li>
                );
              })}
            </ol>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader
          title="Linked tasks"
          description={`${openTasks.length} open of ${linked.length} tasks linked to this project.`}
          action={
            <Link href="/tasks" className="inline-flex items-center gap-1.5 rounded text-xs font-semibold text-accent hover:text-lavender hover:underline">
              <ListChecks className="h-3.5 w-3.5" aria-hidden="true" />
              Open task board
            </Link>
          }
        />
        <CardContent className="p-0">
          {linked.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-muted">No tasks are linked to this project yet.</p>
          ) : (
            <TableWrap>
              <Table>
                <THead>
                  <TR className="hover:bg-transparent">
                    <TH>Task</TH>
                    <TH>Status</TH>
                    <TH>Priority</TH>
                    <TH>Assignee</TH>
                    <TH>Due</TH>
                  </TR>
                </THead>
                <TBody>
                  {linked.map((t) => (
                    <TR key={t.id}>
                      <TD>
                        <p className="font-medium text-ink">{t.title}</p>
                        <p className="font-mono text-[11px] text-faint">{t.key}</p>
                      </TD>
                      <TD><Badge tone={TASK_STATUS_TONE[t.status]}>{TASK_STATUS_LABEL[t.status]}</Badge></TD>
                      <TD><Badge tone={PRIORITY_TONE[t.priority]}>{titleCase(t.priority)}</Badge></TD>
                      <TD className="text-muted">{t.assigneeName ?? "Unassigned"}</TD>
                      <TD className="whitespace-nowrap font-mono text-xs text-muted">{formatDate(t.dueDate)}</TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            </TableWrap>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
