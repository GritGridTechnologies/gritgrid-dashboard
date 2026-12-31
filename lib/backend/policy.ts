import { ENDPOINTS } from "@/lib/backend/endpoints";

/**
 * Per-endpoint transport policy. Every module response is user-scoped or
 * carries operator data, so nothing is cached in shared caches. The table
 * exists so new endpoints must make an explicit cache/timeout/retry choice.
 */
export type EndpointPolicy = {
  sensitivity: "public" | "authenticated" | "sensitive";
  /** Shared HTTP cache behaviour. All dashboard endpoints are private. */
  cache: "no-store";
  timeoutMs: number;
  /** Bounded retries for idempotent GET requests only (mutations never retry). */
  getRetries: number;
};

const PRIVATE_POLICY: EndpointPolicy = {
  sensitivity: "sensitive",
  cache: "no-store",
  timeoutMs: 6000,
  getRetries: 1,
};

export const ENDPOINT_POLICIES: Record<keyof typeof ENDPOINTS, EndpointPolicy> = {
  health: { sensitivity: "public", cache: "no-store", timeoutMs: 5000, getRetries: 0 },
  session: { sensitivity: "authenticated", cache: "no-store", timeoutMs: 4000, getRetries: 0 },
  overview: PRIVATE_POLICY,
  activity: PRIVATE_POLICY,
  employees: PRIVATE_POLICY,
  attendance: PRIVATE_POLICY,
  whatsappConversations: PRIVATE_POLICY,
  whatsappMessages: { ...PRIVATE_POLICY, timeoutMs: 12000 },
  whatsappTemplates: PRIVATE_POLICY,
  inquiries: PRIVATE_POLICY,
  projects: PRIVATE_POLICY,
  tasks: PRIVATE_POLICY,
  orchestrationRuns: PRIVATE_POLICY,
  agents: PRIVATE_POLICY,
  integrations: PRIVATE_POLICY,
  approvals: PRIVATE_POLICY,
  auditLogs: PRIVATE_POLICY,
  settings: PRIVATE_POLICY,
  notifications: PRIVATE_POLICY,
  search: PRIVATE_POLICY,
};

const POLICY_ENTRIES = Object.entries(ENDPOINT_POLICIES) as [keyof typeof ENDPOINTS, EndpointPolicy][];

export function policyForPath(path: string): EndpointPolicy {
  let best: { key: string; policy: EndpointPolicy } | null = null;
  for (const [key, policy] of POLICY_ENTRIES) {
    const base = ENDPOINTS[key];
    if (path === base || path.startsWith(`${base}/`)) {
      if (!best || base.length > best.key.length) best = { key: base, policy };
    }
  }
  return best?.policy ?? PRIVATE_POLICY;
}
