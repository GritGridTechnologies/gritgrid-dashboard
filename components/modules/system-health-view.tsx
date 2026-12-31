"use client";

import { useMemo, useState } from "react";
import {
  Activity,
  CheckCircle2,
  CircleAlert,
  CircleDashed,
  RefreshCw,
  ShieldAlert,
  XCircle,
} from "lucide-react";
import {
  Badge,
  Button,
  Callout,
  Card,
  CardHeader,
  DetailList,
  LiveBadge,
  PageHeader,
  PreviewBadge,
  PreviewFootnote,
  StatCard,
} from "@/components/ui/primitives";
import { DataTable, Td, Th, Tr } from "@/components/ui/data";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { guardAction, type Principal } from "@/lib/auth/permissions";
import type { ServiceCheck, SystemSnapshot } from "@/lib/data/types";
import { serviceStatusTone } from "@/lib/ui/tones";
import { cn, formatDateTime, formatDuration, titleCase } from "@/lib/utils";

interface HealthResponse {
  ok?: boolean;
  data?: SystemSnapshot | null;
  error?: { code?: string; message?: string } | null;
}

const SERVICE_STATUS_LABEL: Record<ServiceCheck["status"], string> = {
  operational: "Operational",
  degraded: "Degraded",
  down: "Down",
  unknown: "Unknown",
  not_instrumented: "Not instrumented",
};

function StatusIcon({ status }: { status: ServiceCheck["status"] }) {
  if (status === "operational") return <CheckCircle2 aria-hidden="true" className="h-4 w-4" />;
  if (status === "degraded") return <CircleAlert aria-hidden="true" className="h-4 w-4" />;
  if (status === "down") return <XCircle aria-hidden="true" className="h-4 w-4" />;
  return <CircleDashed aria-hidden="true" className="h-4 w-4" />;
}

export function SystemHealthView({
  principal,
  initialSnapshot,
}: {
  principal: Principal | null;
  initialSnapshot: SystemSnapshot;
}) {
  const [snapshot, setSnapshot] = useState<SystemSnapshot>(initialSnapshot);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshError, setRefreshError] = useState<string | null>(null);

  const backend = snapshot.backend;
  const apiStatus: ServiceCheck["status"] = !backend.configured
    ? "unknown"
    : backend.reachable
      ? backend.health?.api?.toLowerCase() === "healthy"
        ? "operational"
        : backend.health?.api?.toLowerCase() === "degraded"
          ? "degraded"
          : "down"
      : "down";
  const dbStatus: ServiceCheck["status"] = !backend.configured
    ? "unknown"
    : backend.reachable
      ? backend.health?.database?.toLowerCase() === "healthy"
        ? "operational"
        : "degraded"
      : "unknown";

  const liveChecks = useMemo(() => snapshot.services.filter((service) => service.source === "live"), [snapshot.services]);
  const notInstrumented = useMemo(
    () => snapshot.services.filter((service) => service.source === "not_instrumented"),
    [snapshot.services],
  );
  const liveOperational = liveChecks.filter((service) => service.status === "operational").length;
  const liveProblems = liveChecks.filter((service) => service.status === "degraded" || service.status === "down").length;

  const overall: { label: string; tone: "success" | "warning" | "danger" | "neutral"; icon: React.ReactNode; summary: string } =
    liveProblems > 0
      ? {
          label: apiStatus === "down" ? "Backend unavailable" : "Degraded",
          tone: apiStatus === "down" ? "danger" : "warning",
          icon:
            apiStatus === "down" ? (
              <XCircle aria-hidden="true" className="h-5 w-5" />
            ) : (
              <CircleAlert aria-hidden="true" className="h-5 w-5" />
            ),
          summary:
            backend.reachable
              ? "The backend is reachable but at least one live check is not reporting healthy."
              : backend.configured
                ? "A live backend check failed. Details are shown below."
                : "The backend base URL is not configured in this environment.",
        }
      : {
          label: backend.configured ? "All live checks operational" : "Backend not configured",
          tone: backend.configured ? "success" : "neutral",
          icon: backend.configured ? (
            <CheckCircle2 aria-hidden="true" className="h-5 w-5" />
          ) : (
            <CircleDashed aria-hidden="true" className="h-5 w-5" />
          ),
          summary: backend.configured
            ? "Every live server-side check is reporting healthy. Services without telemetry are listed separately."
            : "Live checks cannot run until GRITGRID_API_BASE_URL is configured on the server.",
        };

  const maintenanceGuard = guardAction(principal, "system.operate", { apiBacked: false });

  async function refresh() {
    if (refreshing) return;
    setRefreshing(true);
    setRefreshError(null);
    try {
      const response = await fetch("/api/system/health", { cache: "no-store" });
      let body: HealthResponse | null = null;
      try {
        body = (await response.json()) as HealthResponse;
      } catch {
        body = null;
      }
      if (body?.data) {
        setSnapshot(body.data);
      } else {
        setRefreshError(body?.error?.message ?? `The health route responded with HTTP ${response.status}.`);
      }
    } catch {
      setRefreshError("Network error: the dashboard health route could not be reached.");
    } finally {
      setRefreshing(false);
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Console / System Health"
        title="System health"
        description="Live server-side checks of the GritGrid backend and this dashboard, plus honest reporting of services that have no telemetry API yet."
        meta={
          <>
            <LiveBadge />
            <span className="text-xs text-muted">Last checked {formatDateTime(snapshot.checkedAt)}</span>
          </>
        }
        actions={
          <>
            <Button
              variant="primary"
              onClick={refresh}
              disabled={refreshing}
              icon={<RefreshCw aria-hidden="true" className={cn("h-4 w-4", refreshing && "animate-spin")} />}
            >
              {refreshing ? "Checking…" : "Re-check now"}
            </Button>
            <Button
              variant="secondary"
              lockReason={maintenanceGuard.reason ?? undefined}
              icon={<Activity aria-hidden="true" className="h-4 w-4" />}
            >
              Run maintenance check
            </Button>
          </>
        }
      />

      {refreshError ? (
        <ErrorState
          title="Refresh failed"
          description={`${refreshError} Showing the last successful snapshot from ${formatDateTime(snapshot.checkedAt)}.`}
          onRetry={refresh}
        />
      ) : null}

      {/* Overall live status */}
      <Card className="rise p-4 sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex items-start gap-3">
            <span
              className={cn(
                "flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border",
                overall.tone === "success" && "border-success/30 bg-success/10 text-success",
                overall.tone === "warning" && "border-warning/30 bg-warning/10 text-warning",
                overall.tone === "danger" && "border-danger/35 bg-danger/10 text-danger",
                overall.tone === "neutral" && "border-border-strong bg-surface-2 text-muted",
              )}
            >
              {overall.icon}
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="eyebrow">Overall status</p>
                <LiveBadge />
              </div>
              <h2 className="mt-1 text-lg font-semibold text-foreground">{overall.label}</h2>
              <p className="mt-1 max-w-2xl text-xs leading-relaxed text-muted">{overall.summary}</p>
            </div>
          </div>
          <div className="grid w-full gap-2 sm:grid-cols-2 lg:w-auto lg:min-w-[320px]">
            <div className="rounded-lg border border-border bg-surface-2 px-3 py-2.5">
              <p className="eyebrow">Backend API</p>
              <div className="mt-1.5 flex items-center justify-between gap-2">
                <Badge tone={serviceStatusTone(apiStatus)} dot>
                  {SERVICE_STATUS_LABEL[apiStatus]}
                </Badge>
                <span className="font-mono text-[11px] text-muted">{formatDuration(backend.latencyMs)}</span>
              </div>
            </div>
            <div className="rounded-lg border border-border bg-surface-2 px-3 py-2.5">
              <p className="eyebrow">Backend database</p>
              <div className="mt-1.5">
                <Badge tone={serviceStatusTone(dbStatus)} dot>
                  {SERVICE_STATUS_LABEL[dbStatus]}
                </Badge>
              </div>
            </div>
          </div>
        </div>
      </Card>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Live checks passing" value={`${liveOperational}/${liveChecks.length}`} hint="Server-side checks run on every load" tone={liveProblems > 0 ? "warning" : "success"} />
        <StatCard label="Backend latency" value={formatDuration(backend.latencyMs)} hint="Measured for the /health request" tone="info" />
        <StatCard label="Live incidents" value={String(snapshot.incidents.length)} hint="Derived from failed live checks" tone={snapshot.incidents.length > 0 ? "danger" : "success"} />
        <StatCard label="Not instrumented" value={String(notInstrumented.length)} hint="No telemetry API connected" tone="neutral" />
      </div>

      <div className="grid gap-4 xl:grid-cols-12">
        {/* Backend details */}
        <Card className="xl:col-span-5">
          <CardHeader
            title="Backend connection"
            description="Read server-side from the configured backend base URL. The URL itself is never sent to the browser."
            action={<LiveBadge />}
          />
          <div className="mt-4 px-4 sm:px-5">
            <DetailList
              items={[
                { label: "Backend configured", value: backend.configured ? "Yes" : "No" },
                { label: "Service", value: backend.info?.service ?? "—" },
                { label: "Version", value: backend.info ? <span className="font-mono text-xs">v{backend.info.version}</span> : "—" },
                { label: "Reported status", value: backend.health?.status ?? "—" },
                { label: "API", value: backend.health?.api ?? "—" },
                { label: "Database", value: backend.health?.database ?? "—" },
                { label: "HTTP status", value: backend.httpStatus != null ? String(backend.httpStatus) : "—" },
                { label: "Checked at", value: formatDateTime(backend.checkedAt) },
              ]}
            />
            {backend.error ? (
              <div className="mt-4">
                <Callout tone="danger" title="Backend check error" icon={<ShieldAlert aria-hidden="true" className="h-4 w-4" />}>
                  {backend.error}
                </Callout>
              </div>
            ) : null}
          </div>
          <div className="mt-4">
            <PreviewFootnote>
              Live check — reads the backend <span className="font-mono">/health</span> and{" "}
              <span className="font-mono">/</span> endpoints server-side. No values on this card are preview data.
            </PreviewFootnote>
          </div>
        </Card>

        {/* Services table */}
        <Card className="xl:col-span-7">
          <CardHeader
            title="Service checks"
            description="Live checks are marked Live. Services without a telemetry API are reported as Not instrumented rather than filled with invented numbers."
            action={<Badge tone="neutral">{snapshot.services.length}</Badge>}
          />
          <div className="mt-3">
            <DataTable caption="Service health checks" minWidth={820}>
              <thead>
                <tr>
                  <Th>Service</Th>
                  <Th>Kind</Th>
                  <Th>Source</Th>
                  <Th>Status</Th>
                  <Th>Detail</Th>
                  <Th align="right">Latency</Th>
                </tr>
              </thead>
              <tbody>
                {snapshot.services.map((service) => (
                  <Tr key={service.id}>
                    <Td>
                      <span className="block font-medium text-foreground">{service.name}</span>
                      <span className="block font-mono text-[11px] text-faint">{service.id}</span>
                    </Td>
                    <Td className="text-muted">{titleCase(service.kind)}</Td>
                    <Td>
                      {service.source === "live" ? (
                        <Badge tone="success">Live</Badge>
                      ) : (
                        <Badge tone="neutral">Not instrumented</Badge>
                      )}
                    </Td>
                    <Td>
                      <Badge tone={serviceStatusTone(service.status)} dot>
                        <span className="inline-flex items-center gap-1.5">
                          {SERVICE_STATUS_LABEL[service.status]}
                        </span>
                      </Badge>
                    </Td>
                    <Td className="max-w-[300px] text-xs text-muted">{service.detail}</Td>
                    <Td align="right" className="whitespace-nowrap font-mono text-xs text-muted">
                      {service.latencyMs != null ? formatDuration(service.latencyMs) : "—"}
                    </Td>
                  </Tr>
                ))}
              </tbody>
            </DataTable>
          </div>
          <div className="border-t border-border px-4 py-3 text-[11px] text-muted sm:px-5">
            Live source rows were checked at {formatDateTime(snapshot.checkedAt)}. Not-instrumented rows have no
            last-checked timestamp because no telemetry API is connected.
          </div>
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-12">
        {/* Incidents */}
        <Card className="xl:col-span-7">
          <CardHeader
            title="Incidents & alerts"
            description="Derived only from failed live checks. No alerting integration is connected, so no historical incidents are shown."
            action={<Badge tone={snapshot.incidents.length > 0 ? "danger" : "neutral"}>{snapshot.incidents.length}</Badge>}
          />
          <div className="mt-4 px-4 sm:px-5">
            {snapshot.incidents.length === 0 ? (
              <EmptyState
                title="No live incidents"
                description="All live checks that ran are passing. Uptime history and alert delivery are not tracked because no observability integration is connected."
                icon={<CheckCircle2 aria-hidden="true" className="h-5 w-5" />}
              />
            ) : (
              <ul className="space-y-2">
                {snapshot.incidents.map((incident) => (
                  <li key={incident.id} className="rounded-lg border border-danger/30 bg-danger/5 p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="flex items-center gap-2 text-sm font-medium text-foreground">
                        <StatusIcon status={incident.severity === "critical" ? "down" : "degraded"} />
                        {incident.title}
                      </span>
                      <Badge tone={incident.severity === "critical" ? "danger" : "warning"}>{titleCase(incident.severity)}</Badge>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-muted">{incident.detail}</p>
                    <p className="mt-1.5 font-mono text-[11px] text-faint">
                      {formatDateTime(incident.at)} · source: live check
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="mt-4">
            <PreviewFootnote>
              Uptime percentage and error-rate history are not available: no observability integration is connected.
            </PreviewFootnote>
          </div>
        </Card>

        {/* Coverage gaps */}
        <Card className="xl:col-span-5">
          <CardHeader
            title="Monitoring coverage"
            description="What this console cannot see yet, and why."
            action={<PreviewBadge />}
          />
          <ul className="mt-3 divide-y divide-border/70">
            {notInstrumented.map((service) => (
              <li key={service.id} className="px-4 py-3 sm:px-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-foreground">{service.name}</span>
                  <Badge tone="neutral">Not instrumented</Badge>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-muted">{service.detail}</p>
              </li>
            ))}
          </ul>
          <div className="mt-4">
            <PreviewFootnote>
              Preview data references — module screens for these services are clearly labelled Preview data.
            </PreviewFootnote>
          </div>
        </Card>
      </div>
    </div>
  );
}
