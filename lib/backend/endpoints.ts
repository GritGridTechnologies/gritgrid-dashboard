/**
 * Single source of truth for backend endpoints the dashboard expects.
 * Documented in README.md under "Backend contract". All paths are relative to
 * GRITGRID_API_BASE_URL and are called server-side only.
 */
export const ENDPOINTS = {
  health: "/health",
  session: "/auth/me",
  overview: "/api/overview",
  activity: "/api/activity",
  employees: "/api/employees",
  attendance: "/api/attendance",
  whatsappConversations: "/api/whatsapp/conversations",
  whatsappMessages: "/api/whatsapp/messages",
  whatsappTemplates: "/api/whatsapp/templates",
  inquiries: "/api/inquiries",
  projects: "/api/projects",
  tasks: "/api/tasks",
  orchestrationRuns: "/api/orchestration/runs",
  agents: "/api/agents",
  integrations: "/api/integrations",
  approvals: "/api/approvals",
  auditLogs: "/api/audit-logs",
  settings: "/api/settings",
  notifications: "/api/notifications",
  search: "/api/search",
} as const;

export type EndpointKey = keyof typeof ENDPOINTS;
