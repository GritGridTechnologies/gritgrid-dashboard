import {
  Activity,
  Blocks,
  Bot,
  CalendarCheck,
  FolderKanban,
  HeartPulse,
  Inbox,
  LayoutDashboard,
  ListChecks,
  MessageCircle,
  ScrollText,
  Settings,
  ShieldCheck,
  Users,
  Workflow,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  id: string;
  label: string;
  href: string;
  icon: LucideIcon;
  description: string;
  /** True when the module is powered by a real API rather than preview data. */
  live?: boolean;
}

export const NAV_ITEMS: NavItem[] = [
  {
    id: "overview",
    label: "Overview",
    href: "/overview",
    icon: LayoutDashboard,
    description: "Executive KPIs, company health, pending approvals and quick actions.",
  },
  {
    id: "activity",
    label: "Company Activity",
    href: "/activity",
    icon: Activity,
    description: "Chronological activity feed across every company module.",
  },
  {
    id: "employees",
    label: "Employees",
    href: "/employees",
    icon: Users,
    description: "Employee directory, roles, departments and employment status.",
  },
  {
    id: "attendance",
    label: "Attendance",
    href: "/attendance",
    icon: CalendarCheck,
    description: "Daily and weekly attendance with exception highlighting.",
  },
  {
    id: "whatsapp",
    label: "WhatsApp",
    href: "/whatsapp",
    icon: MessageCircle,
    description: "Conversation inbox, message history and guarded sending.",
  },
  {
    id: "inquiries",
    label: "Inquiries",
    href: "/inquiries",
    icon: Inbox,
    description: "Inquiry pipeline, ownership, notes and follow-ups.",
  },
  {
    id: "projects",
    label: "Projects",
    href: "/projects",
    icon: FolderKanban,
    description: "Project portfolio, milestones, health and linked tasks.",
  },
  {
    id: "tasks",
    label: "Tasks",
    href: "/tasks",
    icon: ListChecks,
    description: "Task board and list views with assignment and due dates.",
  },
  {
    id: "orchestration",
    label: "Orchestration",
    href: "/orchestration",
    icon: Workflow,
    description: "Techie workflow runs, steps, queues, triggers and approval gates.",
  },
  {
    id: "agents",
    label: "AI Agents",
    href: "/agents",
    icon: Bot,
    description: "Agent directory, health, capabilities, tools and recent runs.",
  },
  {
    id: "integrations",
    label: "Integrations",
    href: "/integrations",
    icon: Blocks,
    description: "Connected services, connection health, scopes and sync status.",
  },
  {
    id: "system-health",
    label: "System Health",
    href: "/system-health",
    icon: HeartPulse,
    description: "Live backend checks, service status and incident visibility.",
    live: true,
  },
  {
    id: "approvals",
    label: "Approvals",
    href: "/approvals",
    icon: ShieldCheck,
    description: "Approval queue with risk levels, previews and audit logging.",
  },
  {
    id: "audit-logs",
    label: "Audit Logs",
    href: "/audit-logs",
    icon: ScrollText,
    description: "Immutable-style audit trail of attempted and completed actions.",
  },
  {
    id: "settings",
    label: "Settings",
    href: "/settings",
    icon: Settings,
    description: "Workspace settings, roles and permissions, and security entry points.",
  },
];

export function findNavItem(pathname: string): NavItem | undefined {
  return NAV_ITEMS.find((item) => pathname === item.href || pathname.startsWith(`${item.href}/`));
}
