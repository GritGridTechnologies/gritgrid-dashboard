import { CheckCircle2, CircleDashed, HelpCircle, ShieldAlert, TerminalSquare } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { getIntegrations } from "@/lib/services/integrations";
import { INTEGRATION_STATUS_LABEL, INTEGRATION_STATUS_TONE } from "@/lib/ui/tones";
import { formatDateTime } from "@/lib/utils";
import { requireDashboardSession } from "@/lib/auth/guards";

export const metadata = { title: "Integrations" };
export const dynamic = "force-dynamic";

const STATUS_ICON = {
  connected: CheckCircle2,
  degraded: ShieldAlert,
  not_configured: CircleDashed,
  error: ShieldAlert,
} as const;

export default async function IntegrationsPage() {
  await requireDashboardSession();
  const integrations = await getIntegrations();
  const data = integrations.data;
  const connected = data.filter((i) => i.status === "connected").length;
  const actionNeeded = data.filter((i) => i.status === "error" || i.status === "degraded").length;
  const notConfigured = data.filter((i) => i.status === "not_configured").length;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Platform"
        title="Integrations"
        description="Truthful connection status for each service the dashboard depends on, derived from live server-side checks. Secret values are never displayed."
        badge={
          <>
            <Badge tone="brand">{connected} connected</Badge>
            <Badge tone={actionNeeded > 0 ? "warn" : "neutral"}>{notConfigured} not configured</Badge>
          </>
        }
      />

      <div className="flex items-start gap-2.5 rounded-xl border border-line bg-surface px-4 py-3 text-xs leading-relaxed text-muted">
        <HelpCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted" aria-hidden="true" />
        <p>
          Status is computed at request time from the live backend probe and from whether the named <span className="font-semibold text-ink">server-side environment variables</span> are present.
          The dashboard never reads or returns the values themselves, and nothing listed here is stored in the browser.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {data.map((item) => {
          const Icon = STATUS_ICON[item.status];
          return (
            <Card key={item.id} className="flex flex-col transition-[border-color,box-shadow] hover:border-brand/30 hover:shadow-glow">
              <CardContent className="flex flex-1 flex-col gap-3 p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-surface-2 ring-1 ring-inset ring-line">
                      <Icon
                        className={`h-4 w-4 ${item.status === "connected" ? "text-success" : item.status === "not_configured" ? "text-faint" : item.status === "degraded" ? "text-warn" : "text-danger"}`}
                        aria-hidden="true"
                      />
                    </span>
                    <div>
                      <h2 className="text-sm font-semibold tracking-tight text-ink">{item.name}</h2>
                      <p className="text-xs text-muted">{item.category}</p>
                    </div>
                  </div>
                  <Badge tone={INTEGRATION_STATUS_TONE[item.status]}>{INTEGRATION_STATUS_LABEL[item.status]}</Badge>
                </div>

                <p className="text-sm leading-relaxed text-muted">{item.detail}</p>

                <div className="grid gap-2 rounded-lg border border-line bg-surface-2 p-3 text-xs sm:grid-cols-2">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-faint">Last checked</p>
                    <p className="mt-0.5 font-mono text-ink">{formatDateTime(item.lastCheckedAt)} IST</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-faint">Last sync</p>
                    <p className="mt-0.5 font-mono text-ink">{item.lastSyncAt ? `${formatDateTime(item.lastSyncAt)} IST` : "Not reported"}</p>
                  </div>
                </div>

                <div>
                  <p className="mb-1.5 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-faint">
                    <TerminalSquare className="h-3 w-3" aria-hidden="true" />
                    Required server environment variables (names only)
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {item.requiredEnvNames.map((name) => (
                      <code key={name} className="rounded-md border border-line bg-surface px-2 py-1 font-mono text-[11px] text-ink">
                        {name}
                      </code>
                    ))}
                  </div>
                </div>

                <p className="mt-auto border-t border-line pt-3 text-xs leading-relaxed text-muted">{item.guidance}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
