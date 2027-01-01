import { PageHeader } from "@/components/ui/page-header";
import { DataSourceBadge, PreviewNotice } from "@/components/ui/data-source";
import { TasksWorkspace } from "@/components/modules/tasks-workspace";
import { getEmployees, getProjects, getTasks } from "@/lib/services/modules";
import { ENDPOINTS } from "@/lib/backend/endpoints";
import { getSession } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";
import { isoDateOnly } from "@/lib/utils";
import { requireDashboardSession } from "@/lib/auth/guards";

export const metadata = { title: "Tasks" };
export const dynamic = "force-dynamic";

type View = "table" | "board" | "calendar";

export default async function TasksPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string; filter?: string; focus?: string }>;
}) {
  await requireDashboardSession();
  const sp = await searchParams;
  const [tasks, employees, projects, session] = await Promise.all([
    getTasks(),
    getEmployees(),
    getProjects(),
    getSession(),
  ]);

  const view: View = sp.view === "board" || sp.view === "calendar" ? sp.view : "table";
  const focusId = typeof sp.focus === "string" ? sp.focus : null;
  const canWrite = session.status === "authenticated" && can(session.viewer.role, "tasks:write");
  const permissionMessage =
    session.status === "authenticated"
      ? `Your role (${session.viewer.role}) does not include "Manage tasks".`
      : `${session.reason} Task changes stay locked until an operator session can be verified.`;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Delivery"
        title="Tasks"
        description="Every task across projects in table, board and calendar views with assignee, priority, status and due-date filters."
        badge={<DataSourceBadge source={tasks.source} reason={tasks.reason} />}
      />
      {tasks.source === "preview" ? (
        <PreviewNotice reason={tasks.reason} endpoint={ENDPOINTS.tasks} checkedAt={tasks.checkedAt} />
      ) : null}

      <TasksWorkspace
        tasks={tasks.data}
        employees={employees.data.map((e) => ({ id: e.id, name: e.name, department: e.department }))}
        projects={projects.data.map((p) => ({ id: p.id, name: p.name }))}
        initialView={view}
        initialOverdue={sp.filter === "overdue"}
        initialFocusId={focusId}
        today={isoDateOnly(new Date())}
        canWrite={canWrite}
        permissionMessage={permissionMessage}
      />
    </div>
  );
}
