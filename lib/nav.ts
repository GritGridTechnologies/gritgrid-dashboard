import type { LucideIcon } from "lucide-react";
import {
  Activity,
  Bot,
  CalendarCheck,
  FolderKanban,
  HeartPulse,
  Inbox,
  LayoutDashboard,
  ListChecks,
  MessageCircle,
  Plug,
  ScrollText,
  Settings,
  ShieldCheck,
  Users,
  Workflow,
} from "lucide-react";

export type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  description: string;
};

export type NavSection = {
  label: string;
  items: NavItem[];
};

export const NAV_SECTIONS: NavSection[] = [
  {
    label: "Workspace",
    items: [
      { label: "Overview", href: "/", icon: LayoutDashboard, description: "Company-wide operating picture" },
      { label: "Company Activity", href: "/company-activity", icon: Activity, description: "Cross-module activity timeline" },
    ],
  },
  {
    label: "People",
    items: [
      { label: "Employees", href: "/employees", icon: Users, description: "Directory and employee records" },
      { label: "Attendance", href: "/attendance", icon: CalendarCheck, description: "Read-only attendance reporting" },
    ],
  },
  {
    label: "Customers",
    items: [
      { label: "WhatsApp", href: "/whatsapp", icon: MessageCircle, description: "Cloud API conversations and templates" },
      { label: "Inquiries", href: "/inquiries", icon: Inbox, description: "Inbound inquiry pipeline" },
    ],
  },
  {
    label: "Delivery",
    items: [
      { label: "Projects", href: "/projects", icon: FolderKanban, description: "Portfolio and delivery tracking" },
      { label: "Tasks", href: "/tasks", icon: ListChecks, description: "Table, board and calendar views" },
      { label: "Orchestration", href: "/orchestration", icon: Workflow, description: "Techie workflow runs and queues" },
      { label: "AI Agents", href: "/ai-agents", icon: Bot, description: "Agent inventory and run metrics" },
    ],
  },
  {
    label: "Platform",
    items: [
      { label: "Integrations", href: "/integrations", icon: Plug, description: "Connection status and setup" },
      { label: "System Health", href: "/system-health", icon: HeartPulse, description: "Live service checks" },
    ],
  },
  {
    label: "Governance",
    items: [
      { label: "Approvals", href: "/approvals", icon: ShieldCheck, description: "Human approval queue" },
      { label: "Audit Logs", href: "/audit-logs", icon: ScrollText, description: "Immutable-style action trail" },
      { label: "Settings", href: "/settings", icon: Settings, description: "Company and workspace settings" },
    ],
  },
];

export const NAV_ITEMS: NavItem[] = NAV_SECTIONS.flatMap((s) => s.items);

export function activeNavLabel(pathname: string): string {
  if (pathname === "/") return "Overview";
  const match = NAV_ITEMS.filter((i) => i.href !== "/")
    .filter((i) => pathname === i.href || pathname.startsWith(`${i.href}/`))
    .sort((a, b) => b.href.length - a.href.length)[0];
  return match?.label ?? "GritGrid";
}

export function activeNavTrail(pathname: string): { section: string | null; label: string; href: string | null } {
  if (pathname === "/") return { section: "Workspace", label: "Overview", href: "/" };
  const match = NAV_ITEMS.filter((i) => i.href !== "/")
    .filter((i) => pathname === i.href || pathname.startsWith(`${i.href}/`))
    .sort((a, b) => b.href.length - a.href.length)[0];
  if (!match) return { section: null, label: "GritGrid", href: null };
  const section = NAV_SECTIONS.find((s) => s.items.some((i) => i.href === match.href))?.label ?? null;
  return { section, label: match.label, href: match.href };
}
