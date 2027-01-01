import { Activity, AlertTriangle, Clock3, Layers, RotateCcw } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { Badge } from "@/components/ui/badge";
import { DataSourceBadge, PreviewNotice } from "@/components/ui/data-source";
import { OrchestrationView } from "@/components/modules/orchestration-view";
import { getWorkflowRuns } from "@/lib/services/modules";
import { ENDPOINTS } from "@/lib/backend/endpoints";
import { getSession } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";
import { formatDuration } from "@/lib/utils";
import { requireDashboardSession } from "@/lib/auth/guards";

export const metadata = { title: "Orchestration" };
export const dynamic = "force-dynamic";

export default async function OrchestrationPage({
  searchParams,
}: {
  searchParams: Promise<{ run?: string }>;
}) {
  await requireDashboardSession();
  const sp = await searchParams;
  const [runs, session] = await Promise.all([getWorkflowRuns(), getSession()]);
  const data = runs.data;

  const failed = data.filter((r) => r.status === "failed").length;
  const active = data.filter((r) => r.status === "running" || r.status === "queued" || r.status === "retrying").length;
  const completed = data.filter((r) => r.status === "success");
  const durations = completed.map((r) => r.durationMs).filter((d): d is number => typeof d === "number");
  const avgDuration = durations.length ? durations.reduce((a, b) => a + b, 0) / durations.length : null;
  const successRate = data.length ? Math.round((completed.length / data.length) * 100) : 0;

  const queues = new Map<string, { total: number; active: number; failed: number }>();
  for (const r of data) {
    const q = queues.get(r.queue) ?? { total: 0, active: 0, failed: 0 };
    q.total += 1;
    if (r.status === "running" || r.status === "queued" || r.status === "retrying") q.active += 1;
    if (r.status === "failed") q.failed += 1;
    queues.set(r.queue, q);
  }

  const canOperate = session.status === "authenticated" && can(session.viewer.role, "orchestration:operate");
  const permissionMessage =
    session.status === "authenticated"
      ? `Your role (${session.viewer.role}) does not include "Operate workflows".`
      : `${session.reason} Retry and cancel controls require a verified operator session with the "Operate workflows" capability.`;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Delivery"
        title="Orchestration"
        description="Techie workflow runs with queues, step timelines, retries, failures, durations and error details."
        badge={<DataSourceBadge source={runs.source} reason={runs.reason} />}
      />
      {runs.source === "preview" ? (
        <PreviewNotice reason={runs.reason} endpoint={ENDPOINTS.orchestrationRuns} checkedAt={runs.checkedAt} />
      ) : null}

      <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Runs" value={data.length} hint={`${active} active · ${completed.length} succeeded`} icon={<Activity className="h-4 w-4" aria-hidden="true" />} tone="navy" />
        <StatCard label="Success rate" value={`${successRate}%`} hint="Completed without failure" icon={<RotateCcw className="h-4 w-4" aria-hidden="true" />} tone={successRate >= 80 ? "emerald" : "gold"} />
        <StatCard label="Failed runs" value={failed} hint={failed > 0 ? "Inspect error details and retry policy" : "No failures in the window"} icon={<AlertTriangle className="h-4 w-4" aria-hidden="true" />} tone={failed > 0 ? "danger" : "neutral"} />
        <StatCard label="Average duration" value={avgDuration !== null ? formatDuration(avgDuration) : "—"} hint="Successful runs only" icon={<Clock3 className="h-4 w-4" aria-hidden="true" />} tone="teal" />
      </div>

      <section aria-label="Queues" className="rounded-xl border border-line bg-surface p-4 card-shadow">
        <div className="mb-3 flex items-center gap-2">
          <Layers className="h-4 w-4 text-muted" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-ink">Queues</h2>
        </div>
        <ul className="flex flex-wrap gap-2">
          {[...queues.entries()].map(([name, q]) => (
            <li key={name} className="flex items-center gap-2 rounded-lg border border-line bg-surface-2 px-3 py-2 text-xs">
              <span className="font-mono font-semibold text-ink">{name}</span>
              <span className="text-muted">{q.total} runs</span>
              {q.active > 0 ? <Badge tone="navy">{q.active} active</Badge> : null}
              {q.failed > 0 ? <Badge tone="danger">{q.failed} failed</Badge> : null}
            </li>
          ))}
        </ul>
      </section>

      <OrchestrationView
        runs={data}
        initialRunId={typeof sp.run === "string" ? sp.run : null}
        canOperate={canOperate}
        permissionMessage={permissionMessage}
      />
    </div>
  );
}
