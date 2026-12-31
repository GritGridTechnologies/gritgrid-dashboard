import "server-only";
import { cache } from "react";
import { titleCase } from "@/lib/utils";
import { summarizeAttendance } from "@/lib/preview/attendance";
import { getHealth, type HealthReport } from "@/lib/services/health";
import {
  getActivity,
  getAgents,
  getApprovals,
  getAttendance,
  getEmployees,
  getInquiries,
  getProjects,
  getTasks,
  getWhatsAppConversations,
  getWhatsAppMessages,
} from "@/lib/services/modules";
import type { ProvenanceState, Sourced } from "@/lib/services/types";
import type { ActivityEvent } from "@/lib/domain/types";

export type AttentionItem = {
  id: string;
  severity: "high" | "medium" | "low";
  title: string;
  detail: string;
  module: string;
  href: string;
};

export type OverviewData = {
  health: HealthReport;
  metrics: {
    workforce: { total: number; active: number; onLeave: number; departments: number };
    attendance: { presentPct: number; present: number; late: number; absent: number; leave: number; total: number };
    inquiries: { open: number; fresh: number; bySource: { name: string; value: number }[] };
    projects: { active: number; atRisk: number; onHold: number; avgProgress: number };
    tasks: { open: number; overdue: number; done: number; byStatus: { name: string; value: number }[] };
    whatsapp: { open: number; unread: number; failed: number; outbound: number; byStatus: { name: string; value: number }[] };
    agents: { total: number; active: number; error: number; runs7d: number; successRate: number };
    approvals: { pending: number; highRisk: number };
  };
  charts: {
    attendanceTrend: { date: string; presentPct: number }[];
    projectProgress: { name: string; progress: number; status: string }[];
    agentOutcomes: { name: string; success: number; failed: number }[];
  };
  attention: AttentionItem[];
  activity: ActivityEvent[];
  /** Per-domain provenance so the UI can show exactly what is live vs preview. */
  provenance: { label: string; source: Sourced<unknown>["source"]; state: ProvenanceState }[];
  previewReasons: string[];
};

export const getOverview = cache(async (): Promise<OverviewData> => {
  const [health, employees, attendance, inquiries, projects, tasks, conversations, messages, agents, approvals, activity] =
    await Promise.all([
      getHealth(),
      getEmployees(),
      getAttendance(),
      getInquiries(),
      getProjects(),
      getTasks(),
      getWhatsAppConversations(),
      getWhatsAppMessages(),
      getAgents(),
      getApprovals(),
      getActivity(),
    ]);

  const emp = employees.data;
  const activeEmployees = emp.filter((e) => e.status === "active" || e.status === "probation");

  const daySummaries = summarizeAttendance(attendance.data);
  const latestDay = daySummaries[daySummaries.length - 1];
  const attendanceMetrics = latestDay
    ? {
        presentPct: latestDay.total ? ((latestDay.present + latestDay.late + latestDay.remote) / latestDay.total) * 100 : 0,
        present: latestDay.present,
        late: latestDay.late,
        absent: latestDay.absent,
        leave: latestDay.leave,
        total: latestDay.total,
      }
    : { presentPct: 0, present: 0, late: 0, absent: 0, leave: 0, total: 0 };

  const trend = daySummaries.slice(-10).map((d) => ({
    date: d.date,
    presentPct: d.total ? Number((((d.present + d.late + d.remote) / d.total) * 100).toFixed(1)) : 0,
  }));

  const openInquiryStatuses = new Set(["new", "in_progress", "waiting"]);
  const openInquiries = inquiries.data.filter((i) => openInquiryStatuses.has(i.status));
  const sourceCounts = new Map<string, number>();
  for (const i of inquiries.data) sourceCounts.set(i.source, (sourceCounts.get(i.source) ?? 0) + 1);

  const activeProjects = projects.data.filter((p) => p.status === "active" || p.status === "at_risk");
  const avgProgress = projects.data.length
    ? Math.round(projects.data.reduce((sum, p) => sum + p.progress, 0) / projects.data.length)
    : 0;

  const today = new Date().toISOString().slice(0, 10);
  const openTaskStatuses = new Set(["backlog", "todo", "in_progress", "review"]);
  const openTasks = tasks.data.filter((t) => openTaskStatuses.has(t.status));
  const overdueTasks = openTasks.filter((t) => t.dueDate.slice(0, 10) < today);
  const taskStatusCounts = new Map<string, number>();
  for (const t of tasks.data) taskStatusCounts.set(t.status, (taskStatusCounts.get(t.status) ?? 0) + 1);

  const waOpen = conversations.data.filter((c) => c.status === "open" || c.status === "pending");
  const waUnread = conversations.data.reduce((sum, c) => sum + c.unread, 0);
  const waFailed = messages.data.filter((m) => m.status === "failed").length;
  const waOutbound = messages.data.filter((m) => m.direction === "outbound").length;
  const waStatusCounts = new Map<string, number>();
  for (const m of messages.data) waStatusCounts.set(m.status, (waStatusCounts.get(m.status) ?? 0) + 1);

  const activeAgents = agents.data.filter((a) => a.status === "active");
  const totalAgentRuns = agents.data.reduce((s, a) => s + a.metrics.runs7d, 0);
  const weightedSuccess = totalAgentRuns
    ? agents.data.reduce((s, a) => s + a.metrics.successRate * a.metrics.runs7d, 0) / totalAgentRuns
    : 0;

  const pendingApprovals = approvals.data.filter((a) => a.status === "pending");

  const attention: AttentionItem[] = [];
  if (health.status !== "healthy") {
    attention.push({
      id: "attn_health",
      severity: "high",
      title: "Backend health is not reporting healthy",
      detail: health.message,
      module: "System Health",
      href: "/system-health",
    });
  }
  for (const p of projects.data.filter((x) => x.status === "at_risk")) {
    attention.push({
      id: `attn_${p.id}`,
      severity: "high",
      title: `${p.name} is at risk`,
      detail: `Target date ${new Date(p.targetDate).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })} · ${p.progress}% complete.`,
      module: "Projects",
      href: `/projects/${p.id}`,
    });
  }
  if (overdueTasks.length > 0) {
    attention.push({
      id: "attn_tasks",
      severity: "medium",
      title: `${overdueTasks.length} overdue task${overdueTasks.length === 1 ? "" : "s"}`,
      detail: "Open tasks whose due date has passed.",
      module: "Tasks",
      href: "/tasks?view=table&filter=overdue",
    });
  }
  if (waFailed > 0) {
    attention.push({
      id: "attn_wa",
      severity: "medium",
      title: `${waFailed} WhatsApp message${waFailed === 1 ? "" : "s"} failed`,
      detail: "Check template approval and sender configuration before retrying.",
      module: "WhatsApp",
      href: "/whatsapp",
    });
  }
  const errorAgents = agents.data.filter((a) => a.status === "error");
  for (const a of errorAgents) {
    attention.push({
      id: `attn_${a.id}`,
      severity: "high",
      title: `${a.name} is in an error state`,
      detail: "Last run failed. Review run history before resuming the agent.",
      module: "AI Agents",
      href: "/ai-agents",
    });
  }
  if (pendingApprovals.length > 0) {
    attention.push({
      id: "attn_approvals",
      severity: pendingApprovals.some((a) => a.risk === "high") ? "high" : "medium",
      title: `${pendingApprovals.length} approval${pendingApprovals.length === 1 ? "" : "s"} waiting`,
      detail: `${pendingApprovals.filter((a) => a.risk === "high").length} marked high risk.`,
      module: "Approvals",
      href: "/approvals",
    });
  }

  const healthState: ProvenanceState = health.reachable
    ? health.status === "healthy"
      ? "live"
      : "error"
    : health.configured
      ? "error"
      : "not_connected";

  const sources: { label: string; source: Sourced<unknown>["source"]; state: ProvenanceState }[] = [
    { label: "Backend health", source: health.reachable && health.status === "healthy" ? "live" : "preview", state: healthState },
    { label: "Company activity", source: activity.source, state: activity.state },
    { label: "Workforce", source: employees.source, state: employees.state },
    { label: "Attendance", source: attendance.source, state: attendance.state },
    { label: "Inquiries", source: inquiries.source, state: inquiries.state },
    { label: "Projects", source: projects.source, state: projects.state },
    { label: "Tasks", source: tasks.source, state: tasks.state },
    { label: "WhatsApp", source: conversations.source, state: conversations.state },
    { label: "AI Agents", source: agents.source, state: agents.state },
    { label: "Approvals", source: approvals.source, state: approvals.state },
  ];

  const previewReasons = Array.from(
    new Set(
      [employees, attendance, inquiries, projects, tasks, conversations, messages, agents, approvals, activity]
        .filter((s) => s.source === "preview" && s.reason)
        .map((s) => s.reason as string),
    ),
  );

  return {
    health,
    metrics: {
      workforce: {
        total: emp.length,
        active: activeEmployees.length,
        onLeave: emp.filter((e) => e.status === "on_leave").length,
        departments: new Set(emp.map((e) => e.department)).size,
      },
      attendance: attendanceMetrics,
      inquiries: {
        open: openInquiries.length,
        fresh: inquiries.data.filter((i) => i.status === "new").length,
        bySource: [...sourceCounts.entries()].map(([source, value]) => ({ name: titleCase(source), value })),
      },
      projects: {
        active: activeProjects.length,
        atRisk: projects.data.filter((p) => p.status === "at_risk").length,
        onHold: projects.data.filter((p) => p.status === "on_hold").length,
        avgProgress,
      },
      tasks: {
        open: openTasks.length,
        overdue: overdueTasks.length,
        done: tasks.data.filter((t) => t.status === "done").length,
        byStatus: [...taskStatusCounts.entries()].map(([status, value]) => ({ name: titleCase(status), value })),
      },
      whatsapp: {
        open: waOpen.length,
        unread: waUnread,
        failed: waFailed,
        outbound: waOutbound,
        byStatus: [...waStatusCounts.entries()].map(([status, value]) => ({ name: titleCase(status), value })),
      },
      agents: {
        total: agents.data.length,
        active: activeAgents.length,
        error: errorAgents.length,
        runs7d: totalAgentRuns,
        successRate: Number(weightedSuccess.toFixed(1)),
      },
      approvals: {
        pending: pendingApprovals.length,
        highRisk: pendingApprovals.filter((a) => a.risk === "high").length,
      },
    },
    charts: {
      attendanceTrend: trend,
      projectProgress: projects.data
        .filter((p) => p.status !== "completed")
        .slice(0, 5)
        .map((p) => ({
          name: p.code,
          progress: p.progress,
          status: p.status,
        })),
      agentOutcomes: agents.data.slice(0, 6).map((a) => ({
        name: a.name.split(" ")[0],
        success: a.runs.filter((r) => r.status === "success").length,
        failed: a.runs.filter((r) => r.status === "failed").length,
      })),
    },
    attention,
    activity: activity.data.slice(0, 8),
    provenance: sources,
    previewReasons,
  };
});
