import { FolderKanban, AlertTriangle, CheckCircle2, Gauge } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { DataSourceBadge, PreviewNotice } from "@/components/ui/data-source";
import { ProjectsPortfolio } from "@/components/modules/projects-portfolio";
import { getProjects, getTasks } from "@/lib/services/modules";
import { ENDPOINTS } from "@/lib/backend/endpoints";
import { requireDashboardSession } from "@/lib/auth/guards";

export const metadata = { title: "Projects" };
export const dynamic = "force-dynamic";

export default async function ProjectsPage() {
  await requireDashboardSession();
  const [projects, tasks] = await Promise.all([getProjects(), getTasks()]);
  const data = projects.data;

  const taskCounts: Record<string, { open: number; total: number }> = {};
  for (const t of tasks.data) {
    const entry = (taskCounts[t.projectId] ??= { open: 0, total: 0 });
    entry.total += 1;
    if (t.status !== "done") entry.open += 1;
  }

  const active = data.filter((p) => p.status === "active").length;
  const atRisk = data.filter((p) => p.status === "at_risk").length;
  const completed = data.filter((p) => p.status === "completed").length;
  const avg = data.length ? Math.round(data.reduce((s, p) => s + p.progress, 0) / data.length) : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Delivery"
        title="Projects"
        description="Portfolio of client and internal engagements with ownership, progress, milestones and linked tasks."
        badge={<DataSourceBadge source={projects.source} reason={projects.reason} />}
      />
      {projects.source === "preview" ? (
        <PreviewNotice reason={projects.reason} endpoint={ENDPOINTS.projects} checkedAt={projects.checkedAt} />
      ) : null}

      <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Active projects" value={active} hint={`${data.length} in portfolio`} icon={<FolderKanban className="h-4 w-4" aria-hidden="true" />} tone="brand" />
        <StatCard label="At risk" value={atRisk} hint={atRisk > 0 ? "Needs intervention" : "None flagged"} icon={<AlertTriangle className="h-4 w-4" aria-hidden="true" />} tone={atRisk > 0 ? "danger" : "neutral"} />
        <StatCard label="Completed" value={completed} hint="Delivered and accepted" icon={<CheckCircle2 className="h-4 w-4" aria-hidden="true" />} tone="emerald" />
        <StatCard label="Average progress" value={`${avg}%`} hint="Across all projects" icon={<Gauge className="h-4 w-4" aria-hidden="true" />} tone="navy" />
      </div>

      <ProjectsPortfolio projects={data} taskCounts={taskCounts} />
    </div>
  );
}
