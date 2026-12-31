import "server-only";
import { getBackendHealth, getBackendServiceInfo } from "@/lib/api/backend";
import type { BackendSnapshot, Incident, ServiceCheck, ServiceStatus, SystemSnapshot } from "./types";

function mapHealthValue(value: string, reachable: boolean): ServiceStatus {
  if (!reachable) return "down";
  const normalized = value.toLowerCase();
  if (normalized === "healthy" || normalized === "ok" || normalized === "up") return "operational";
  if (normalized === "degraded") return "degraded";
  return "down";
}

export async function getBackendSnapshot(): Promise<BackendSnapshot> {
  const checkedAt = new Date().toISOString();
  const [health, info] = await Promise.all([getBackendHealth(), getBackendServiceInfo()]);

  const configured = health.ok || health.error.kind !== "not_configured";
  const error = health.ok ? null : health.error.message;

  return {
    configured,
    reachable: health.ok,
    health: health.ok
      ? { status: health.data.status, api: health.data.api, database: health.data.database }
      : null,
    info: info.ok ? { service: info.data.service, version: info.data.version, status: info.data.status } : null,
    error,
    latencyMs: health.latencyMs,
    httpStatus: health.httpStatus,
    checkedAt,
  };
}

/**
 * Build the system snapshot from real server-side checks. Services without a
 * telemetry API are reported honestly as "not instrumented" rather than filled
 * with invented numbers.
 */
export async function getSystemSnapshot(): Promise<SystemSnapshot> {
  const checkedAt = new Date().toISOString();
  const [health, info] = await Promise.all([getBackendHealth(), getBackendServiceInfo()]);
  const configured = health.ok || health.error.kind !== "not_configured";
  const reachable = health.ok;

  const services: ServiceCheck[] = [
    {
      id: "svc-dashboard",
      name: "Dashboard web app",
      kind: "app",
      source: "live",
      status: "operational",
      detail: "This server rendered the request successfully.",
      latencyMs: null,
      httpStatus: 200,
      lastCheckedAt: checkedAt,
    },
    {
      id: "svc-backend-api",
      name: "GritGrid backend API",
      kind: "api",
      source: "live",
      status: !configured
        ? "unknown"
        : reachable
          ? mapHealthValue(health.data.api, true)
          : health.error.kind === "timeout" || health.error.kind === "network"
            ? "down"
            : "degraded",
      detail: !configured
        ? "GRITGRID_API_BASE_URL is not configured in this environment."
        : reachable
          ? `Backend /health reports api="${health.data.api}".`
          : health.error.message,
      latencyMs: health.latencyMs,
      httpStatus: health.httpStatus,
      lastCheckedAt: checkedAt,
    },
    {
      id: "svc-backend-db",
      name: "Backend database",
      kind: "database",
      source: "live",
      status: !configured
        ? "unknown"
        : reachable
          ? mapHealthValue(health.data.database, true)
          : "unknown",
      detail: !configured
        ? "Not checked because the backend base URL is not configured."
        : reachable
          ? `Backend /health reports database="${health.data.database}".`
          : "Database status could not be read because the backend health check failed.",
      latencyMs: null,
      httpStatus: reachable ? health.httpStatus : null,
      lastCheckedAt: checkedAt,
    },
    {
      id: "svc-backend-info",
      name: "Backend service metadata",
      kind: "api",
      source: "live",
      status: info.ok ? "operational" : configured ? "degraded" : "unknown",
      detail: info.ok
        ? `${info.data.service} · version ${info.data.version} · status "${info.data.status}".`
        : info.error.message,
      latencyMs: info.latencyMs,
      httpStatus: info.httpStatus,
      lastCheckedAt: checkedAt,
    },
    {
      id: "svc-queues",
      name: "Techie orchestration queues",
      kind: "queue",
      source: "not_instrumented",
      status: "not_instrumented",
      detail: "No queue telemetry API is connected. Queue figures on Orchestration are preview data.",
      latencyMs: null,
      httpStatus: null,
      lastCheckedAt: null,
    },
    {
      id: "svc-whatsapp",
      name: "WhatsApp messaging gateway",
      kind: "integration",
      source: "not_instrumented",
      status: "not_instrumented",
      detail: "No messaging API is connected. Sending fails closed until a server-side provider is configured.",
      latencyMs: null,
      httpStatus: null,
      lastCheckedAt: null,
    },
    {
      id: "svc-integrations",
      name: "Integration sync workers",
      kind: "integration",
      source: "not_instrumented",
      status: "not_instrumented",
      detail: "No integration management API is connected. Integration records are preview data.",
      latencyMs: null,
      httpStatus: null,
      lastCheckedAt: null,
    },
    {
      id: "svc-monitoring",
      name: "Monitoring & alerting",
      kind: "observability",
      source: "not_instrumented",
      status: "not_instrumented",
      detail: "No observability integration is connected, so uptime history and alerts are not tracked here.",
      latencyMs: null,
      httpStatus: null,
      lastCheckedAt: null,
    },
  ];

  const incidents: Incident[] = [];
  if (configured && !reachable) {
    incidents.push({
      id: "inc-backend",
      severity: "critical",
      title: "Backend health check failed",
      detail: health.error.message,
      at: checkedAt,
      source: "live",
    });
  } else if (reachable) {
    if (mapHealthValue(health.data.api, true) !== "operational") {
      incidents.push({
        id: "inc-api-degraded",
        severity: "warning",
        title: "Backend API reported as degraded",
        detail: `Backend /health reports api="${health.data.api}".`,
        at: checkedAt,
        source: "live",
      });
    }
    if (mapHealthValue(health.data.database, true) !== "operational") {
      incidents.push({
        id: "inc-db-degraded",
        severity: "warning",
        title: "Backend database reported as degraded",
        detail: `Backend /health reports database="${health.data.database}".`,
        at: checkedAt,
        source: "live",
      });
    }
  }

  return {
    backend: {
      configured,
      reachable,
      health: reachable ? { status: health.data.status, api: health.data.api, database: health.data.database } : null,
      info: info.ok ? { service: info.data.service, version: info.data.version, status: info.data.status } : null,
      error: reachable ? null : health.error.message,
      latencyMs: health.latencyMs,
      httpStatus: health.httpStatus,
      checkedAt,
    },
    services,
    incidents,
    checkedAt,
  };
}
