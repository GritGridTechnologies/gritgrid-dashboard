export type Role = "admin" | "operations" | "viewer";

export type Capability =
  | "dashboard:view"
  | "employees:view"
  | "employees:manage"
  | "attendance:view"
  | "inquiries:view"
  | "inquiries:manage"
  | "inquiries:assign"
  | "projects:view"
  | "projects:manage"
  | "tasks:view"
  | "tasks:manage"
  | "orchestration:view"
  | "orchestration:manage"
  | "agents:view"
  | "agents:manage"
  | "whatsapp:view"
  | "whatsapp:send"
  | "whatsapp:templates:manage"
  | "approvals:view"
  | "approvals:decide"
  | "audit:view"
  | "integrations:view"
  | "integrations:manage"
  | "system:health:view"
  | "settings:manage"
  | "notifications:view";

const VIEW_CAPABILITIES: Capability[] = [
  "dashboard:view",
  "employees:view",
  "attendance:view",
  "inquiries:view",
  "projects:view",
  "tasks:view",
  "orchestration:view",
  "agents:view",
  "whatsapp:view",
  "approvals:view",
  "integrations:view",
  "system:health:view",
  "notifications:view",
];

export const ROLE_CAPABILITIES: Record<Role, readonly Capability[]> = {
  admin: [
    ...VIEW_CAPABILITIES,
    "employees:manage",
    "inquiries:manage",
    "inquiries:assign",
    "projects:manage",
    "tasks:manage",
    "orchestration:manage",
    "agents:manage",
    "whatsapp:send",
    "whatsapp:templates:manage",
    "approvals:decide",
    "audit:view",
    "integrations:manage",
    "settings:manage",
  ],
  operations: [
    ...VIEW_CAPABILITIES,
    "inquiries:manage",
    "inquiries:assign",
    "projects:manage",
    "tasks:manage",
    "orchestration:manage",
    "whatsapp:send",
    "whatsapp:templates:manage",
    "approvals:decide",
    "audit:view",
  ],
  viewer: [...VIEW_CAPABILITIES],
};

export const CAPABILITY_LABELS: Record<Capability, string> = {
  "dashboard:view": "View dashboard",
  "employees:view": "View employees",
  "employees:manage": "Manage employees",
  "attendance:view": "View attendance",
  "inquiries:view": "View inquiries",
  "inquiries:manage": "Update inquiries",
  "inquiries:assign": "Assign inquiries",
  "projects:view": "View projects",
  "projects:manage": "Manage projects",
  "tasks:view": "View tasks",
  "tasks:manage": "Manage tasks",
  "orchestration:view": "View orchestration",
  "orchestration:manage": "Operate workflows",
  "agents:view": "View AI agents",
  "agents:manage": "Manage AI agents",
  "whatsapp:view": "View WhatsApp",
  "whatsapp:send": "Send WhatsApp messages",
  "whatsapp:templates:manage": "Manage WhatsApp templates",
  "approvals:view": "View approvals",
  "approvals:decide": "Decide approvals",
  "audit:view": "View audit logs",
  "integrations:view": "View integrations",
  "integrations:manage": "Manage integrations",
  "system:health:view": "View system health",
  "settings:manage": "Change settings",
  "notifications:view": "View notifications",
};

/** Fail closed: unknown roles and unknown capabilities return false. */
export function can(role: Role, capability: Capability): boolean {
  const list = ROLE_CAPABILITIES[role];
  return Array.isArray(list) ? list.includes(capability) : false;
}

export function canAny(role: Role, capabilities: readonly Capability[]): boolean {
  return capabilities.some((capability) => can(role, capability));
}

export function capabilitiesFor(role: Role): readonly Capability[] {
  return ROLE_CAPABILITIES[role] ?? [];
}

export function isRole(value: unknown): value is Role {
  return value === "admin" || value === "operations" || value === "viewer";
}

export const CAPABILITY_GROUPS: { label: string; capabilities: Capability[] }[] = [
  { label: "Dashboard & notifications", capabilities: ["dashboard:view", "notifications:view"] },
  { label: "Employees & attendance", capabilities: ["employees:view", "employees:manage", "attendance:view"] },
  { label: "Inquiries", capabilities: ["inquiries:view", "inquiries:manage", "inquiries:assign"] },
  { label: "Projects & tasks", capabilities: ["projects:view", "projects:manage", "tasks:view", "tasks:manage"] },
  { label: "Orchestration & agents", capabilities: ["orchestration:view", "orchestration:manage", "agents:view", "agents:manage"] },
  { label: "WhatsApp", capabilities: ["whatsapp:view", "whatsapp:send", "whatsapp:templates:manage"] },
  { label: "Approvals & audit", capabilities: ["approvals:view", "approvals:decide", "audit:view"] },
  { label: "Integrations, health & settings", capabilities: ["integrations:view", "integrations:manage", "system:health:view", "settings:manage"] },
];
