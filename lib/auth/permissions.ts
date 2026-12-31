export type Role = "owner" | "admin" | "ops_manager" | "agent_operator" | "analyst" | "viewer";

export type Capability =
  | "preview.read"
  | "employees.manage"
  | "attendance.manage"
  | "whatsapp.send"
  | "inquiries.manage"
  | "projects.manage"
  | "tasks.manage"
  | "tasks.delete"
  | "orchestration.control"
  | "agents.configure"
  | "integrations.manage"
  | "approvals.decide"
  | "audit.read"
  | "audit.export"
  | "settings.manage"
  | "system.operate";

export interface Principal {
  id: string;
  name: string;
  role: Role;
  email?: string;
}

export interface RoleDefinition {
  id: Role;
  label: string;
  summary: string;
}

export interface CapabilityDefinition {
  id: Capability;
  label: string;
  description: string;
}

export const ROLES: RoleDefinition[] = [
  { id: "owner", label: "Owner", summary: "Full control including workspace settings and destructive operations." },
  { id: "admin", label: "Admin", summary: "Manages people, operations, integrations and approvals." },
  { id: "ops_manager", label: "Operations Manager", summary: "Runs day-to-day inquiries, projects, tasks and attendance." },
  { id: "agent_operator", label: "Agent Operator", summary: "Operates orchestration workflows and AI agents." },
  { id: "analyst", label: "Analyst", summary: "Read-only access plus audit log review and export." },
  { id: "viewer", label: "Viewer", summary: "Read-only access to preview workspace modules." },
];

export const CAPABILITIES: CapabilityDefinition[] = [
  { id: "preview.read", label: "View workspace modules", description: "Open preview workspace modules and live system health." },
  { id: "employees.manage", label: "Manage employees", description: "Create, edit and deactivate employee records." },
  { id: "attendance.manage", label: "Manage attendance", description: "Correct attendance records and resolve exceptions." },
  { id: "whatsapp.send", label: "Send WhatsApp messages", description: "Confirm and send outbound WhatsApp messages." },
  { id: "inquiries.manage", label: "Manage inquiries", description: "Assign inquiries, change status and add notes." },
  { id: "projects.manage", label: "Manage projects", description: "Edit projects, milestones and health." },
  { id: "tasks.manage", label: "Manage tasks", description: "Create, edit, assign and move tasks." },
  { id: "tasks.delete", label: "Delete tasks", description: "Permanently delete a task after confirmation." },
  { id: "orchestration.control", label: "Control orchestration", description: "Retry, pause, resume or cancel workflow runs." },
  { id: "agents.configure", label: "Configure AI agents", description: "Enable, disable or change agent configuration." },
  { id: "integrations.manage", label: "Manage integrations", description: "Connect, reconnect or disconnect integrations." },
  { id: "approvals.decide", label: "Decide approvals", description: "Approve, reject or request changes on approval requests." },
  { id: "audit.read", label: "Read audit logs", description: "Search and inspect the audit trail." },
  { id: "audit.export", label: "Export audit logs", description: "Export audit records from the workspace." },
  { id: "settings.manage", label: "Manage settings", description: "Change workspace and notification settings." },
  { id: "system.operate", label: "Run system operations", description: "Trigger operational maintenance actions from System Health." },
];

const ALL: Capability[] = CAPABILITIES.map((capability) => capability.id);

export const ROLE_CAPABILITIES: Record<Role, Capability[]> = {
  owner: ALL,
  admin: ALL.filter((capability) => capability !== "system.operate"),
  ops_manager: [
    "preview.read",
    "employees.manage",
    "attendance.manage",
    "whatsapp.send",
    "inquiries.manage",
    "projects.manage",
    "tasks.manage",
    "audit.read",
  ],
  agent_operator: [
    "preview.read",
    "orchestration.control",
    "agents.configure",
    "tasks.manage",
    "whatsapp.send",
    "audit.read",
  ],
  analyst: ["preview.read", "audit.read", "audit.export"],
  viewer: ["preview.read"],
};

export const MUTATING_CAPABILITIES: Capability[] = [
  "employees.manage",
  "attendance.manage",
  "whatsapp.send",
  "inquiries.manage",
  "projects.manage",
  "tasks.manage",
  "tasks.delete",
  "orchestration.control",
  "agents.configure",
  "integrations.manage",
  "approvals.decide",
  "audit.export",
  "settings.manage",
  "system.operate",
];

export function roleLabel(role: Role): string {
  return ROLES.find((entry) => entry.id === role)?.label ?? role;
}

export function can(principal: Principal | null, capability: Capability): boolean {
  if (!principal) return false;
  return ROLE_CAPABILITIES[principal.role]?.includes(capability) ?? false;
}

export function rolesWithCapability(capability: Capability): Role[] {
  return ROLES.filter((role) => ROLE_CAPABILITIES[role.id].includes(capability)).map((role) => role.id);
}

export interface GuardOptions {
  /** Whether a real server-side API exists for this action. */
  apiBacked: boolean;
}

export interface GuardResult {
  allowed: boolean;
  /** Short button-caption explanation when not allowed. */
  reason: string | null;
  /** Longer explanation for callouts inside dialogs/panels. */
  detail: string | null;
}

/**
 * Central guard for any action that changes state.
 * Fails closed: no authenticated principal means no mutation, regardless of API availability.
 */
export function guardAction(
  principal: Principal | null,
  capability: Capability,
  options: GuardOptions,
): GuardResult {
  if (!principal) {
    return {
      allowed: false,
      reason: "Locked — no authenticated session",
      detail:
        "No auth provider is connected to this dashboard yet, so no verified principal exists. Sensitive actions fail closed until sign-in is configured.",
    };
  }
  if (!can(principal, capability)) {
    return {
      allowed: false,
      reason: "Locked — role lacks permission",
      detail: `Your role (${roleLabel(principal.role)}) does not grant "${capability}". Required roles: ${rolesWithCapability(capability)
        .map(roleLabel)
        .join(", ")}.`,
    };
  }
  if (!options.apiBacked) {
    return {
      allowed: false,
      reason: "Locked — no write API connected",
      detail:
        "This module is running on preview data. No write API is connected, so the action is disabled rather than faked.",
    };
  }
  return { allowed: true, reason: null, detail: null };
}
