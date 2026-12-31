import "server-only";
import { cache } from "react";
import { getSession } from "@/lib/auth/session";
import { getHealth } from "@/lib/services/health";
import { getApprovals, getEmployees, getInquiries, getProjects, getTasks, getWorkflowRuns } from "@/lib/services/modules";
import { getNotifications } from "@/lib/services/notifications";
import { NAV_ITEMS } from "@/lib/nav";
import type { ProvenanceState } from "@/lib/services/types";

export type SearchEntry = { id: string; label: string; sublabel: string; href: string; group: string };

export type ShellNotification = {
  id: string;
  title: string;
  detail: string;
  href: string;
  tone: "warn" | "danger" | "brand";
};

export type ShellData = {
  session:
    | { authenticated: true; name: string; email: string; role: string; title?: string }
    | { authenticated: false; reason: string; code: string };
  searchIndex: SearchEntry[];
  searchIsPreview: boolean;
  notifications: ShellNotification[];
  notificationsSource: "live" | "preview";
  notificationsState: ProvenanceState;
  dataMode: "live" | "preview";
  today: string;
};

export const getShellData = cache(async (): Promise<ShellData> => {
  const [session, health, employees, projects, inquiries, tasks, approvals, runs, backendNotifications] = await Promise.all([
    getSession(),
    getHealth(),
    getEmployees(),
    getProjects(),
    getInquiries(),
    getTasks(),
    getApprovals(),
    getWorkflowRuns(),
    getNotifications(),
  ]);

  const searchIndex: SearchEntry[] = [
    ...NAV_ITEMS.map((item) => ({
      id: `nav_${item.href}`,
      label: item.label,
      sublabel: item.description,
      href: item.href,
      group: "Pages",
    })),
    ...employees.data.slice(0, 40).map((e) => ({
      id: `emp_${e.id}`,
      label: e.name,
      sublabel: `${e.role} · ${e.department}`,
      href: `/employees/${e.id}`,
      group: "Employees",
    })),
    ...projects.data.map((p) => ({
      id: `prj_${p.id}`,
      label: p.name,
      sublabel: `${p.code} · ${p.client}`,
      href: `/projects/${p.id}`,
      group: "Projects",
    })),
    ...inquiries.data.map((i) => ({
      id: `inq_${i.id}`,
      label: `${i.ref} · ${i.subject}`,
      sublabel: `${i.contactName} · ${i.status.replace("_", " ")}`,
      href: `/inquiries/${i.id}`,
      group: "Inquiries",
    })),
    ...tasks.data.slice(0, 60).map((t) => ({
      id: `tsk_${t.id}`,
      label: `${t.key} · ${t.title}`,
      sublabel: `${t.projectName} · ${t.status.replace("_", " ")}`,
      href: `/tasks?focus=${t.id}`,
      group: "Tasks",
    })),
  ];

  const derivedNotifications: ShellNotification[] = [];

  if (health.status !== "healthy") {
    derivedNotifications.push({
      id: "n_health",
      title: "Backend health needs attention",
      detail: health.message,
      href: "/system-health",
      tone: "danger",
    });
  }

  for (const approval of approvals.data.filter((a) => a.status === "pending" && a.risk === "high")) {
    derivedNotifications.push({
      id: `n_${approval.id}`,
      title: `High-risk approval ${approval.ref}`,
      detail: approval.title,
      href: "/approvals",
      tone: "warn",
    });
  }

  for (const run of runs.data.filter((r) => r.status === "failed")) {
    derivedNotifications.push({
      id: `n_${run.id}`,
      title: `Workflow failed: ${run.workflowName}`,
      detail: run.error ?? "Run failed without an error message.",
      href: `/orchestration?run=${run.id}`,
      tone: "danger",
    });
  }

  for (const project of projects.data.filter((p) => p.status === "at_risk")) {
    derivedNotifications.push({
      id: `n_${project.id}`,
      title: `Project at risk: ${project.name}`,
      detail: `${project.progress}% complete · target date approaching`,
      href: `/projects/${project.id}`,
      tone: "warn",
    });
  }

  const notifications: ShellNotification[] =
    backendNotifications.source === "live"
      ? backendNotifications.data.map((n) => ({ id: n.id, title: n.title, detail: n.detail, href: n.href, tone: n.tone }))
      : derivedNotifications;

  const anyPreview = [employees, projects, inquiries, tasks, approvals, runs].some((s) => s.source === "preview");

  return {
    session:
      session.status === "authenticated"
        ? {
            authenticated: true,
            name: session.viewer.name,
            email: session.viewer.email,
            role: session.viewer.role,
            title: session.viewer.title,
          }
        : { authenticated: false, reason: session.reason, code: session.code },
    searchIndex,
    searchIsPreview: anyPreview,
    notifications: notifications.slice(0, 8),
    notificationsSource: backendNotifications.source,
    notificationsState: backendNotifications.state,
    dataMode: anyPreview || !health.reachable ? "preview" : "live",
    today: new Intl.DateTimeFormat("en-GB", {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "Asia/Kolkata",
    }).format(new Date()),
  };
});
