import { Bot, Activity, AlertTriangle, Timer } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { DataSourceBadge, PreviewNotice } from "@/components/ui/data-source";
import { AgentsGrid } from "@/components/modules/agents-grid";
import { getAgents } from "@/lib/services/modules";
import { ENDPOINTS } from "@/lib/backend/endpoints";
import { formatDuration, formatNumber } from "@/lib/utils";
import { requireDashboardSession } from "@/lib/auth/guards";

export const metadata = { title: "AI Agents" };
export const dynamic = "force-dynamic";

export default async function AiAgentsPage() {
  await requireDashboardSession();
  const agents = await getAgents();
  const data = agents.data;

  const active = data.filter((a) => a.status === "active").length;
  const errored = data.filter((a) => a.status === "error").length;
  const totalRuns = data.reduce((s, a) => s + a.metrics.runs7d, 0);
  const weightedSuccess = totalRuns
    ? data.reduce((s, a) => s + a.metrics.successRate * a.metrics.runs7d, 0) / totalRuns
    : 0;
  const latencies = data.filter((a) => a.metrics.avgLatencyMs > 0).map((a) => a.metrics.avgLatencyMs);
  const avgLatency = latencies.length ? latencies.reduce((x, y) => x + y, 0) / latencies.length : 0;
  const anyCost = data.some((a) => a.metrics.costInr7d !== null);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Delivery"
        title="AI Agents"
        description="Inventory of agents with status, capabilities, recent runs and reported metrics. Cost is shown only when the backend reports it."
        badge={<DataSourceBadge source={agents.source} reason={agents.reason} />}
      />
      {agents.source === "preview" ? (
        <PreviewNotice reason={agents.reason} endpoint={ENDPOINTS.agents} checkedAt={agents.checkedAt} />
      ) : null}

      <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Agents" value={data.length} hint={`${active} active · ${data.length - active} not active`} icon={<Bot className="h-4 w-4" aria-hidden="true" />} tone="navy" />
        <StatCard label="Runs (7 days)" value={formatNumber(totalRuns)} hint="Across all agents" icon={<Activity className="h-4 w-4" aria-hidden="true" />} tone="brand" />
        <StatCard label="Weighted success rate" value={`${weightedSuccess.toFixed(1)}%`} hint="Weighted by 7-day run volume" icon={<Timer className="h-4 w-4" aria-hidden="true" />} tone={weightedSuccess >= 95 ? "emerald" : "gold"} />
        <StatCard
          label="Agents in error"
          value={errored}
          hint={errored > 0 ? "Review run history before resuming" : `Avg latency ${formatDuration(avgLatency)}`}
          icon={<AlertTriangle className="h-4 w-4" aria-hidden="true" />}
          tone={errored > 0 ? "danger" : "neutral"}
        />
      </div>

      {!anyCost ? (
        <p className="rounded-xl border border-line bg-surface px-4 py-3 text-xs leading-relaxed text-muted">
          <span className="font-semibold text-ink">Cost reporting:</span> the backend does not currently return cost per agent, so
          cost is shown as &ldquo;Not reported&rdquo; rather than estimated.
        </p>
      ) : null}

      <AgentsGrid agents={data} />
    </div>
  );
}
