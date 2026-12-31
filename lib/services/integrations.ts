import "server-only";
import { cache } from "react";
import { ENDPOINTS } from "@/lib/backend/endpoints";
import type { Integration, IntegrationStatus } from "@/lib/domain/types";
import { getSession } from "@/lib/auth/session";
import { getHealth } from "@/lib/services/health";
import { getWhatsAppConversations } from "@/lib/services/modules";
import { liveResult, type Sourced } from "@/lib/services/types";

function envPresent(names: string[]): string[] {
  return names.filter((name) => Boolean(process.env[name]?.trim()));
}

function integrationStatusFromEnv(names: string[]): IntegrationStatus {
  return envPresent(names).length > 0 ? "connected" : "not_configured";
}

/**
 * Integration status is derived from real server-side signals only:
 * the live backend health probe, the live session check, the availability
 * state of WhatsApp module endpoints, and presence of named server
 * environment variables. No secret values are read into the response or UI.
 */
export const getIntegrations = cache(async (): Promise<Sourced<Integration[]>> => {
  const checkedAt = new Date().toISOString();
  const [health, session, conversations] = await Promise.all([getHealth(), getSession(), getWhatsAppConversations()]);

  const backendStatus: IntegrationStatus = !health.configured
    ? "not_configured"
    : health.reachable
      ? health.status === "healthy"
        ? "connected"
        : "degraded"
      : "error";

  const authStatus: IntegrationStatus =
    session.status === "authenticated"
      ? "connected"
      : session.code === "auth_unavailable" || session.code === "no_session_cookie"
        ? "not_configured"
        : session.code === "invalid_session"
          ? "degraded"
          : "error";

  const authDetail =
    session.status === "authenticated"
      ? `Session verified via GET ${ENDPOINTS.session} as ${session.viewer.name} (${session.viewer.role}).`
      : `${session.reason} Write actions stay locked until a verified session exists.`;

  const whatsappStatus: IntegrationStatus =
    conversations.state === "live"
      ? "connected"
      : conversations.state === "forbidden" || conversations.state === "unauthenticated"
        ? "degraded"
        : conversations.state === "error"
          ? "error"
          : "not_configured";

  const whatsappDetail =
    conversations.state === "live"
      ? "WhatsApp module endpoints answered with valid data. Sending still requires session, capability, template/session policy, explicit confirmation and audit."
      : `WhatsApp module endpoints are not connected (${conversations.reason ?? "unavailable"}). Sending is locked and preview data is shown. Credentials stay on the backend.`;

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
      guidance:
        "Server-only base URL of the GritGrid backend. Module screens show preview data until their endpoints exist on this service.",
    },
    {
      id: "auth",
      name: "Operator authentication",
      category: "Identity",
      status: authStatus,
      detail: authDetail,
      lastCheckedAt: checkedAt,
      lastSyncAt: null,
      requiredEnvNames: ["GRITGRID_API_BASE_URL"],
      guidance:
        "Backend must expose GET /auth/me returning the verified session user and role, and set an HttpOnly, Secure session cookie for this domain.",
    },
    {
      id: "whatsapp",
      name: "WhatsApp Cloud API",
      category: "Customer messaging",
      status: whatsappStatus,
      detail: whatsappDetail,
      lastCheckedAt: conversations.checkedAt,
      lastSyncAt: null,
      requiredEnvNames: ["GRITGRID_API_BASE_URL"],
      guidance:
        "Meta Cloud API credentials belong on the backend only. The dashboard verifies GET /api/whatsapp/conversations before enabling POST /api/whatsapp/messages and never handles Meta tokens.",
    },
    {
      id: "audit",
      name: "Audit log storage",
      category: "Governance",
      status: "not_configured",
      detail:
        "Durable audit persistence requires the backend GET/POST /api/audit-logs endpoints, which are not connected yet. Sensitive attempts are written to redacted structured server logs only and marked log-only.",
      lastCheckedAt: checkedAt,
      lastSyncAt: null,
      requiredEnvNames: ["GRITGRID_API_BASE_URL"],
      guidance:
        "Expose an append-only audit store at /api/audit-logs (GET list, POST append) accepting the dashboard audit event contract.",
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
