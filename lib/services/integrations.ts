import "server-only";
import { cache } from "react";
import type { Integration, IntegrationStatus } from "@/lib/domain/types";
import { getHealth } from "@/lib/services/health";
import { liveResult, type Sourced } from "@/lib/services/types";

function envPresent(names: string[]): string[] {
  return names.filter((name) => Boolean(process.env[name]?.trim()));
}

function integrationStatusFromEnv(names: string[]): IntegrationStatus {
  return envPresent(names).length > 0 ? "connected" : "not_configured";
}

/**
 * Integration status is derived from real server-side signals only:
 * the live backend health probe and presence of named server environment
 * variables. No secret values are read into the response or UI.
 */
export const getIntegrations = cache(async (): Promise<Sourced<Integration[]>> => {
  const checkedAt = new Date().toISOString();
  const health = await getHealth();

  const backendStatus: IntegrationStatus = !health.configured
    ? "not_configured"
    : health.reachable
      ? health.status === "healthy"
        ? "connected"
        : "degraded"
      : "error";

  const gatewayEnv = ["AI_GATEWAY_API_KEY", "VERCEL_OIDC_TOKEN"];
  const gatewayStatus = integrationStatusFromEnv(gatewayEnv);

  const items: Integration[] = [
    {
      id: "backend",
      name: "GritGrid Backend API",
      category: "Core platform",
      status: backendStatus,
      detail: health.reachable
        ? `Live probe of ${health.endpoint} returned HTTP ${health.httpStatus} in ${health.latencyMs ?? "?"} ms. API: ${health.api}, database: ${health.database}.`
        : health.message,
      lastCheckedAt: health.checkedAt,
      lastSyncAt: null,
      requiredEnvNames: ["GRITGRID_API_BASE_URL"],
      guidance: "Server-only base URL of the GritGrid backend. Module screens show preview data until their endpoints exist on this service.",
    },
    {
      id: "auth",
      name: "Operator authentication",
      category: "Identity",
      status: "not_configured",
      detail:
        "GET /auth/me is not available on the backend, so operator sign-in cannot be verified. Write actions stay locked until it is.",
      lastCheckedAt: checkedAt,
      lastSyncAt: null,
      requiredEnvNames: ["GRITGRID_API_BASE_URL"],
      guidance: "Backend must expose GET /auth/me returning the verified session user and role, and set a session cookie for this domain.",
    },
    {
      id: "whatsapp",
      name: "WhatsApp Cloud API",
      category: "Customer messaging",
      status: integrationStatusFromEnv(["WHATSAPP_ACCESS_TOKEN", "WHATSAPP_PHONE_NUMBER_ID"]),
      detail:
        "Sending is proxied through the backend; the dashboard never receives Meta credentials. Outbound send is disabled until the backend endpoint and credentials are configured.",
      lastCheckedAt: checkedAt,
      lastSyncAt: null,
      requiredEnvNames: ["WHATSAPP_ACCESS_TOKEN", "WHATSAPP_PHONE_NUMBER_ID", "WHATSAPP_VERIFY_TOKEN"],
      guidance:
        "Set the Meta Cloud API credentials on the backend only. The dashboard calls POST /api/whatsapp/messages server-side and never handles tokens in the browser.",
    },
    {
      id: "supabase",
      name: "Supabase",
      category: "Data",
      status: integrationStatusFromEnv(["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY"]),
      detail:
        "No Supabase project credentials are configured for this deployment. The dashboard reads through the GritGrid backend instead.",
      lastCheckedAt: checkedAt,
      lastSyncAt: null,
      requiredEnvNames: ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY"],
      guidance: "Only needed if Supabase is chosen as the primary data store. Not required for backend-proxied reads.",
    },
    {
      id: "ai-gateway",
      name: "Vercel AI Gateway",
      category: "AI runtime",
      status: gatewayStatus,
      detail:
        gatewayStatus === "connected"
          ? "Server-side runtime credential detected. Agent metrics are shown by the AI Agents module once its backend endpoint reports them."
          : "No AI Gateway credential was detected on the server.",
      lastCheckedAt: checkedAt,
      lastSyncAt: null,
      requiredEnvNames: gatewayEnv,
      guidance: "Used for model-backed agent features. Runtime-managed on Vercel; no browser key is required or exposed.",
    },
    {
      id: "email",
      name: "Transactional email (Resend)",
      category: "Notifications",
      status: integrationStatusFromEnv(["RESEND_API_KEY"]),
      detail: "No email provider key is configured on the server, so notification emails are not dispatched from the dashboard.",
      lastCheckedAt: checkedAt,
      lastSyncAt: null,
      requiredEnvNames: ["RESEND_API_KEY"],
      guidance: "Add a server-side provider key when email notifications are enabled.",
    },
  ];

  return liveResult(items, checkedAt);
});
