import "server-only";
import { getSystemSnapshot } from "@/lib/data/system";
import {
  PREVIEW_ACTIVITY,
  PREVIEW_APPROVALS,
  PREVIEW_ATTENDANCE,
  PREVIEW_EMPLOYEES,
  PREVIEW_INQUIRIES,
  PREVIEW_INTEGRATIONS,
  PREVIEW_PROJECTS,
  PREVIEW_TASKS,
  PREVIEW_TODAY,
} from "@/lib/data/preview";
import type {
  InquiryStatus,
  OverviewData,
  ProjectHealth,
  TaskStatus,
} from "@/lib/data/types";

const INQUIRY_STAGES: InquiryStatus[] = ["new", "contacted", "qualified", "proposal", "won", "lost"];
const PROJECT_HEALTH: ProjectHealth[] = ["on_track", "watch", "blocked"];
const TASK_STATUSES: TaskStatus[] = ["backlog", "todo", "in_progress", "review", "blocked", "done"];

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export async function getOverviewData(): Promise<OverviewData> {
  const system = await getSystemSnapshot();

  const employeesTotal = PREVIEW_EMPLOYEES.length;
  const activeEmployees = PREVIEW_EMPLOYEES.filter(
    (employee) => employee.status === "active" || employee.status === "probation",
  ).length;
  const onLeaveEmployees = PREVIEW_EMPLOYEES.filter((employee) => employee.status === "on_leave").length;

  const todayRecords = PREVIEW_ATTENDANCE.filter((record) => record.date === PREVIEW_TODAY);
  const attendance = {
    date: PREVIEW_TODAY,
    total: todayRecords.length,
    present: todayRecords.filter((record) => record.status === "present").length,
    late: todayRecords.filter((record) => record.status === "late").length,
    absent: todayRecords.filter((record) => record.status === "absent").length,
    leave: todayRecords.filter((record) => record.status === "leave").length,
  };

  const openInquiries = PREVIEW_INQUIRIES.filter(
    (inquiry) => inquiry.status !== "won" && inquiry.status !== "lost",
  );
  const newInquiries = PREVIEW_INQUIRIES.filter((inquiry) => inquiry.status === "new").length;
  const urgentInquiries = openInquiries.filter((inquiry) => inquiry.priority === "urgent").length;

  const activeProjects = PREVIEW_PROJECTS.filter((project) => project.status === "active");
  const blockedProjects = PREVIEW_PROJECTS.filter((project) => project.health === "blocked").length;
  const onHoldProjects = PREVIEW_PROJECTS.filter((project) => project.status === "on_hold").length;

  const cutoff = new Date(`${PREVIEW_TODAY}T23:59:59+05:30`).getTime() + SEVEN_DAYS_MS;
  const todayStart = new Date(`${PREVIEW_TODAY}T00:00:00+05:30`).getTime();
  const tasksDueSoon = PREVIEW_TASKS.filter((task) => {
    if (!task.dueDate || task.status === "done") return false;
    const due = new Date(`${task.dueDate}T23:59:59+05:30`).getTime();
    return due >= todayStart && due <= cutoff;
  });
  const blockedTasks = PREVIEW_TASKS.filter((task) => task.status === "blocked").length;

  const pendingApprovals = PREVIEW_APPROVALS.filter((approval) => approval.status === "pending");
  const criticalApprovals = pendingApprovals.filter((approval) => approval.risk === "critical").length;

  const kpis: OverviewData["kpis"] = [
    {
      id: "kpi-employees",
      label: "Active employees",
      value: String(activeEmployees),
      hint: `${employeesTotal} records · ${onLeaveEmployees} on leave`,
      href: "/employees",
      tone: "primary",
    },
    {
      id: "kpi-attendance",
      label: "Present today",
      value: String(attendance.present + attendance.late),
      hint: `${attendance.late} late · ${attendance.leave} leave · ${attendance.absent} absent`,
      href: "/attendance",
      tone: "success",
    },
    {
      id: "kpi-inquiries",
      label: "Open inquiries",
      value: String(openInquiries.length),
      hint: `${newInquiries} new · ${urgentInquiries} urgent`,
      href: "/inquiries",
      tone: "info",
    },
    {
      id: "kpi-projects",
      label: "Active projects",
      value: String(activeProjects.length),
      hint: `${onHoldProjects} on hold · ${blockedProjects} blocked health`,
      href: "/projects",
      tone: "accent",
    },
    {
      id: "kpi-tasks",
      label: "Tasks due in 7 days",
      value: String(tasksDueSoon.length),
      hint: `${blockedTasks} blocked across the board`,
      href: "/tasks",
      tone: "warning",
    },
    {
      id: "kpi-approvals",
      label: "Pending approvals",
      value: String(pendingApprovals.length),
      hint: `${criticalApprovals} critical risk · decisions locked`,
      href: "/approvals",
      tone: pendingApprovals.length > 0 ? "danger" : "neutral",
    },
  ];

  return {
    system,
    previewDate: PREVIEW_TODAY,
    kpis,
    attendance,
    pipeline: INQUIRY_STAGES.map((status) => ({
      status,
      count: PREVIEW_INQUIRIES.filter((inquiry) => inquiry.status === status).length,
    })),
    projectHealth: PROJECT_HEALTH.map((health) => ({
      health,
      count: PREVIEW_PROJECTS.filter((project) => project.health === health).length,
    })),
    taskLoad: TASK_STATUSES.map((status) => ({
      status,
      count: PREVIEW_TASKS.filter((task) => task.status === status).length,
    })),
    recentActivity: [...PREVIEW_ACTIVITY].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 6),
    pendingApprovals: pendingApprovals.slice(0, 4),
    integrations: PREVIEW_INTEGRATIONS,
  };
}
