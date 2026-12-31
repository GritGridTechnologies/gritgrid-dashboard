export type Role = "admin" | "operations" | "viewer";

export type Capability =
  | "employees:write"
  | "whatsapp:send"
  | "inquiries:write"
  | "projects:write"
  | "tasks:write"
  | "orchestration:operate"
  | "approvals:decide"
  | "settings:write"
  | "audit:read";

export const ROLE_CAPABILITIES: Record<Role, Capability[]> = {
  admin: [
    "employees:write",
    "whatsapp:send",
    "inquiries:write",
    "projects:write",
    "tasks:write",
    "orchestration:operate",
    "approvals:decide",
    "settings:write",
    "audit:read",
  ],
  operations: [
    "whatsapp:send",
    "inquiries:write",
    "projects:write",
    "tasks:write",
    "orchestration:operate",
    "approvals:decide",
    "audit:read",
  ],
  viewer: [],
};

export const CAPABILITY_LABELS: Record<Capability, string> = {
  "employees:write": "Manage employees",
  "whatsapp:send": "Send WhatsApp messages",
  "inquiries:write": "Update inquiries",
  "projects:write": "Manage projects",
  "tasks:write": "Manage tasks",
  "orchestration:operate": "Operate workflows",
  "approvals:decide": "Decide approvals",
  "settings:write": "Change settings",
  "audit:read": "View audit logs",
};

export function can(role: Role, capability: Capability): boolean {
  return ROLE_CAPABILITIES[role]?.includes(capability) ?? false;
}

export function isRole(value: unknown): value is Role {
  return value === "admin" || value === "operations" || value === "viewer";
}
