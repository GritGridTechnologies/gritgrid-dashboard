"use client";

import { useState } from "react";
import { CheckCircle2, HelpCircle, RefreshCw, ShieldAlert, XCircle } from "lucide-react";
import type { HealthStatus, ServiceCheck } from "@/lib/domain/types";
import type { HealthReport } from "@/lib/services/health";
import { HEALTH_LABEL, HEALTH_TONE } from "@/lib/ui/tones";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { formatDateTime, formatDuration } from "@/lib/utils";

const STATUS_ICON: Record<HealthStatus, typeof CheckCircle2> = {
  healthy: CheckCircle2,
  degraded: ShieldAlert,
  unhealthy: XCircle,
  unknown: HelpCircle,
};

const STATUS_COLOR: Record<HealthStatus, string> = {
  healthy: "text-success",
  degraded: "text-warn",
  unhealthy: "text-danger",
  unknown: "text-faint",
};

export function HealthPanel({
  initialHealth,
  initialChecks,
}: {
  initialHealth: HealthReport;
  initialChecks: ServiceCheck[];
}) {
  const [health, setHealth] = useState(initialHealth);
  const [checks, setChecks] = useState(initialChecks);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runCheck = async () => {
    setRunning(true);
    setError(null);
    try {
      const res = await fetch("/api/health", { cache: "no-store" });
      if (!res.ok) throw new Error(`Health check request failed with HTTP ${res.status}`);
      const payload = (await res.json()) as { health: HealthReport; checks: ServiceCheck[] };
      setHealth(payload.health);
      setChecks(payload.checks);
    } catch (err) {
      setError(err instanceof Error ? err.message : "The health check could not be completed.");
    } finally {
      setRunning(false);
    }
  };

  const primaryIcon = STATUS_ICON[health.status];

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="flex flex-col gap-5 p-5 md:flex-row md:items-center md:justify-between">
          <div className="flex items-start gap-4">
            <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-elevated ring-1 ring-inset ring-line ${STATUS_COLOR[health.status]}`}>
              {(() => {
                const Icon = primaryIcon;
                return <Icon className="h-6 w-6" aria-hidden="true" />;
              })()}
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-semibold tracking-tight text-ink">Backend health: {HEALTH_LABEL[health.status]}</h2>
                <Badge tone={HEALTH_TONE[health.status]}>{HEALTH_LABEL[health.status]}</Badge>
              </div>
              <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted">{health.message}</p>
              <p className="mt-1.5 font-mono text-[11px] text-faint">
                {health.endpoint}
                {health.httpStatus !== null ? ` · HTTP ${health.httpStatus}` : ""}
                {health.latencyMs !== null ? ` · ${health.latencyMs} ms` : ""} · checked {formatDateTime(health.checkedAt)} IST
              </p>
            </div>
          </div>
          <div className="flex shrink-0 flex-col items-stretch gap-2 sm:flex-row md:flex-col">
            <Button variant="primary" onClick={runCheck} disabled={running}>
              <RefreshCw className={`h-4 w-4 ${running ? "animate-spin" : ""}`} aria-hidden="true" />
              {running ? "Checking…" : "Run live check"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {error ? (
        <p role="alert" className="rounded-lg border border-danger/25 bg-danger-soft/60 px-3.5 py-2.5 text-sm text-danger">
          {error}
        </p>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        {checks.map((check) => {
          const Icon = STATUS_ICON[check.status];
          return (
            <Card key={check.name}>
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${STATUS_COLOR[check.status]}`} aria-hidden="true" />
                    <div>
                      <h3 className="text-sm font-semibold text-ink">{check.name}</h3>
                      <p className="mt-0.5 text-[11px] uppercase tracking-wide text-faint">{check.evidence}</p>
                    </div>
                  </div>
                  <Badge tone={HEALTH_TONE[check.status]}>{HEALTH_LABEL[check.status]}</Badge>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-muted">{check.detail}</p>
                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 border-t border-line pt-3 font-mono text-[11px] text-faint">
                  <span>Latency: {check.latencyMs !== null ? formatDuration(check.latencyMs) : "Not reported"}</span>
                  <span>Checked: {formatDateTime(check.checkedAt)} IST</span>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card>
        <CardHeader title="What this page does not claim" description="Status is only marked healthy when there is direct evidence." />
        <CardContent className="space-y-2 text-sm leading-relaxed text-muted">
          <p>
            <span className="font-medium text-ink">Uptime:</span> no uptime history endpoint is exposed, so uptime percentages are not
            shown rather than estimated.
          </p>
          <p>
            <span className="font-medium text-ink">Unverified services:</span> workflow queue, WhatsApp Cloud API and authentication are
            reported as <span className="font-medium text-ink">Unknown</span> until real health checks exist for them.
          </p>
          <p>
            <span className="font-medium text-ink">Error rates:</span> the backend health payload reports component state only, so
            request error rates are not displayed.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
