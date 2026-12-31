import type { Task, TaskPriority, TaskStatus } from "@/lib/domain/types";
import { previewEmployees } from "@/lib/preview/employees";
import { previewProjects } from "@/lib/preview/projects";
import { isoDateOnly } from "@/lib/utils";

type Seed = [title: string, projectIndex: number, status: TaskStatus, priority: TaskPriority, dueOffsetDays: number, assigneeEmpNo: number];

const SEEDS: Seed[] = [
  ["Define API contract for overview metrics", 0, "done", "high", -6, 5],
  ["Wire backend health probe into system health page", 0, "done", "high", -3, 7],
  ["Build approvals queue layout", 0, "in_progress", "high", 2, 6],
  ["Audit log redaction review", 0, "review", "high", 1, 13],
  ["Role capability matrix sign-off", 0, "todo", "medium", 4, 2],
  ["UAT script for governance modules", 0, "backlog", "medium", 9, 12],
  ["Import 12 store master records", 1, "done", "medium", -12, 12],
  ["Pilot feedback triage — 3 stores", 1, "done", "high", -8, 18],
  ["Store manager training deck", 1, "in_progress", "medium", 1, 14],
  ["Schedule training sessions for store leads", 1, "todo", "low", 5, 12],
  ["Rollout checklist for remaining stores", 1, "todo", "high", 6, 11],
  ["Confirm telematics vendor sandbox access", 2, "in_progress", "urgent", -2, 13],
  ["Design dispatch status board", 2, "in_progress", "high", 2, 14],
  ["Map delivery notification templates", 2, "todo", "medium", 3, 18],
  ["Draft risk mitigation note for pilot delay", 2, "backlog", "high", 1, 11],
  ["Document ERP sandbox endpoints", 3, "in_progress", "medium", 3, 9],
  ["Security questionnaire response for Arka", 3, "todo", "medium", 6, 13],
  ["Scope purchase order field mapping", 3, "backlog", "low", 10, 9],
  ["Techie run timeline component", 4, "in_progress", "high", 2, 6],
  ["Retry policy unit tests", 4, "done", "medium", -5, 5],
  ["Queue depth alert thresholds", 4, "todo", "medium", 5, 7],
  ["Failure alert routing to on-call", 4, "backlog", "high", 8, 7],
  ["Attendance anomaly detection query", 7, "in_progress", "high", 1, 9],
  ["Biometric sync staging test", 7, "review", "high", 0, 10],
  ["Supervisor dashboard empty states", 7, "todo", "medium", 4, 6],
  ["Pilot review meeting notes", 7, "backlog", "low", 12, 10],
  ["Reissue corrected invoice for Bansal Motors", 0, "todo", "medium", -1, 22],
  ["Update service desk SLA draft for Pillai", 6, "in_progress", "medium", 3, 12],
  ["Accessibility pass on dashboard navigation", 0, "review", "medium", 2, 6],
  ["Prepare weekly operations digest template", 0, "backlog", "low", 7, 23],
];

export function previewTasks(now: Date = new Date()): Task[] {
  const projects = previewProjects();
  const employees = previewEmployees();
  return SEEDS.map(([title, projectIndex, status, priority, dueOffset, assigneeEmpNo], i) => {
    const project = projects[projectIndex];
    const assignee = employees.find((e) => e.id === `emp_${String(assigneeEmpNo).padStart(3, "0")}`) ?? null;
    const due = new Date(now);
    due.setDate(due.getDate() + dueOffset);
    const created = new Date(now);
    created.setDate(created.getDate() - Math.abs(dueOffset) - 7);
    const updated = new Date(now);
    updated.setDate(updated.getDate() - Math.min(6, Math.floor(i / 5)));
    return {
      id: `tsk_${String(i + 1).padStart(3, "0")}`,
      key: `${project.code}-${String(101 + i)}`,
      title,
      description: `${title}. Tracked under ${project.name} for ${project.client}.`,
      projectId: project.id,
      projectName: project.name,
      status,
      priority,
      assigneeId: assignee?.id ?? null,
      assigneeName: assignee?.name ?? null,
      dueDate: isoDateOnly(due),
      createdAt: created.toISOString(),
      updatedAt: updated.toISOString(),
      tags: priority === "urgent" ? ["blocker"] : status === "review" ? ["review"] : [],
    };
  });
}
