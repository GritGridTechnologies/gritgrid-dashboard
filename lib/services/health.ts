import "server-only";
import { cache } from "react";
import { backendRequest, describeFailure, getApiBaseUrl } from "@/lib/backend/client";
import { ENDPOINTS } from "@/lib/backend/endpoints";
import type { HealthStatus, ServiceCheck } from "@/lib/domain/types";
import { isRecord } from "@/lib/services/validate";

export type HealthReport = {
  configured: boolean;
  reachable: boolean;
  status: HealthStatus;
  api: string;
  database: string;
  latencyMs: number | null;
  checkedAt: string;
  endpoint: string;
  httpStatus: number | null;
  message: string;
};

function normalise(value: unknown): string {
  return typeof value === "string" && value.trim() ? value.trim().toLowerCase() : "unknown";
}

function toHealthStatus(value: string): HealthStatus {
  if (value === "healthy" || value === "ok" || value === "up" || value === "pass") return "healthy";
  if (value === "degraded" || value === "partial" || value === "warning") return "degraded";
  if (value === "unhealthy" || value === "error" || value === "down" || value === "fail") return "unhealthy";
  return "unknown";
}

/**
 * Real backend health probe. Never reports "healthy" without an observed
 * successful response from the configured backend.
 */
export const getHealth = cache(async (): Promise<HealthReport> => {
  const checkedAt = new Date().toISOString();
  const endpoint = ENDPOINTS.health;
  const configured = Boolean(getApiBaseUrl());

  if (!configured) {
    return {
      configured: false,
      reachable: false,
      status: "unknown",
      api: "not configured",
      database: "not configured",
      latencyMs: null,
      checkedAt,
      endpoint,
      httpStatus: null,
      message: "GRITGRID_API_BASE_URL is not set on the server.",
    };
  }

  const res = await backendRequest<unknown>(endpoint, { timeoutMs: 5000, fresh: true });

  if (!res.ok) {
    return {
      configured: true,
      reachable: res.error.code !== "timeout" && res.error.code !== "unavailable" ? res.status !== null : false,
      status: "unhealthy",
      api: "unreachable",
      database: "unknown",
      latencyMs: res.latencyMs,
      checkedAt,
      endpoint,
      httpStatus: res.status,
      message: describeFailure(res.error),
    };
  }

  const payload = isRecord(res.data) ? res.data : {};
  const apiStatus = normalise(payload.api ?? payload.status);
  const dbStatus = normalise(payload.database ?? payload.db);
  const overall = toHealthStatus(apiStatus === "unknown" ? normalise(payload.status) : apiStatus);
  const database = toHealthStatus(dbStatus);

  let status: HealthStatus = overall;
  if (overall === "healthy" && database === "unhealthy") status = "degraded";

  return {
    configured: true,
    reachable: true,
    status,
    api: apiStatus,
    database: dbStatus,
    latencyMs: res.latencyMs,
    checkedAt,
    endpoint,
    httpStatus: res.status,
    message:
      status === "healthy"
        ? "Backend reported healthy API and database in the last live check."
        : "Backend responded but reported a non-healthy status.",
  };
});

export function buildServiceChecks(health: HealthReport): ServiceCheck[] {
  const checks: ServiceCheck[] = [
    {
      name: "GritGrid Backend API",
      status: health.status,
      detail:
        health.httpStatus !== null
          ? `HTTP ${health.httpStatus} from ${health.endpoint}${health.latencyMs !== null ? ` in ${health.latencyMs} ms` : ""}. API: ${health.api}.`
          : health.message,
      latencyMs: health.latencyMs,
      checkedAt: health.checkedAt,
      evidence: health.reachable ? "Live probe response received" : "Live probe failed",
    },
    {
      name: "Database (as reported by backend)",
      status: toHealthStatus(health.database),
      detail:
        health.database === "unknown"
          ? "The backend health payload did not include a database status."
          : `Backend reported database: ${health.database}.`,
      latencyMs: null,
      checkedAt: health.checkedAt,
      evidence: health.reachable ? `Field "database" in ${health.endpoint} response` : "No response received",
    },
    {
      name: "Dashboard web application",
      status: "healthy",
      detail: "This server-rendered route rendered the response you are viewing.",
      latencyMs: null,
      checkedAt: new Date().toISOString(),
      evidence: "Self check during this request",
    },
    {
      name: "Techie workflow queue",
      status: "unknown",
      detail: "No queue health endpoint is exposed by the backend yet, so queue health is not claimed.",
      latencyMs: null,
      checkedAt: health.checkedAt,
      evidence: "Not reported — requires a backend queue health endpoint",
    },
    {
      name: "WhatsApp Cloud API",
      status: "unknown",
      detail: "Messaging credentials are not configured on the server, so no outbound probe was attempted.",
      latencyMs: null,
      checkedAt: health.checkedAt,
      evidence: "Not reported — no server-side WhatsApp credentials configured",
    },
    {
      name: "Authentication provider",
      status: "unknown",
      detail: "The backend session endpoint (/auth/me) is not available, so sign-in status cannot be verified.",
      latencyMs: null,
      checkedAt: health.checkedAt,
      evidence: "Not reported — session endpoint unavailable",
    },
  ];
  return checks;
}
