import { Database, HeartPulse, Server, Timer } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { DataSourceBadge, PreviewNotice } from "@/components/ui/data-source";
import { HealthPanel } from "@/components/modules/health-panel";
import { buildServiceChecks, getHealth } from "@/lib/services/health";
import { ENDPOINTS } from "@/lib/backend/endpoints";
import { HEALTH_LABEL } from "@/lib/ui/tones";
import { formatDateTime } from "@/lib/utils";
import { requireDashboardSession } from "@/lib/auth/guards";

export const metadata = { title: "System Health" };
export const dynamic = "force-dynamic";

export default async function SystemHealthPage() {
  await requireDashboardSession();
  const health = await getHealth();
  const checks = buildServiceChecks(health);
  const dbStatus = checks.find((c) => c.name.startsWith("Database"))?.status ?? "unknown";

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Platform"
        title="System Health"
        description="Live, evidence-based service checks for the GritGrid backend, database and platform. Nothing is marked healthy without an observed response."
        badge={
          <DataSourceBadge
            source={health.configured ? "live" : "preview"}
            reason={health.configured ? undefined : health.message}
          />
        }
      />

      {!health.configured ? (
        <PreviewNotice reason={health.message} endpoint={ENDPOINTS.health} checkedAt={health.checkedAt} />
      ) : null}

      <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Backend API"
          value={HEALTH_LABEL[health.status]}
          hint={health.reachable ? `HTTP ${health.httpStatus} · ${health.endpoint}` : health.message}
          icon={<Server className="h-4 w-4" aria-hidden="true" />}
          tone={health.status === "healthy" ? "emerald" : health.status === "unknown" ? "neutral" : "coral"}
        />
        <StatCard
          label="Database (reported)"
          value={HEALTH_LABEL[dbStatus]}
          hint="Component state reported in the backend health payload"
          icon={<Database className="h-4 w-4" aria-hidden="true" />}
          tone={dbStatus === "healthy" ? "emerald" : dbStatus === "unknown" ? "neutral" : dbStatus === "degraded" ? "gold" : "coral"}
        />
        <StatCard
          label="Probe latency"
          value={health.latencyMs !== null ? `${health.latencyMs} ms` : "—"}
          hint="Measured on the server during this request"
          icon={<Timer className="h-4 w-4" aria-hidden="true" />}
          tone="lavender"
        />
        <StatCard
          label="Last checked"
          value={formatDateTime(health.checkedAt).split(", ")[1] ?? "—"}
          hint={formatDateTime(health.checkedAt)}
          icon={<HeartPulse className="h-4 w-4" aria-hidden="true" />}
          tone="neutral"
        />
      </div>

      <HealthPanel initialHealth={health} initialChecks={checks} />
    </div>
  );
}
