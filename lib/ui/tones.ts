import type {
  AgentStatus,
  ApprovalStatus,
  AttendanceStatus,
  EmployeeStatus,
  InquiryStatus,
  IntegrationStatus,
  Milestone,
  Priority,
  ProjectHealth,
  ProjectStatus,
  ResultTone,
  RiskLevel,
  RunStatus,
  ServiceStatus,
  StepStatus,
  TaskStatus,
} from "@/lib/data/types";

export type Tone = "neutral" | "primary" | "accent" | "success" | "warning" | "danger" | "info";

export const resultTone = (value: ResultTone): Tone =>
  value === "success" ? "success" : value === "pending" ? "warning" : "danger";

export const employeeStatusTone = (value: EmployeeStatus): Tone =>
  value === "active" ? "success" : value === "probation" ? "info" : value === "on_leave" ? "warning" : "neutral";

export const attendanceStatusTone = (value: AttendanceStatus): Tone =>
  value === "present" ? "success" : value === "late" ? "warning" : value === "absent" ? "danger" : "info";

export const inquiryStatusTone = (value: InquiryStatus): Tone =>
  value === "new"
    ? "info"
    : value === "contacted"
      ? "primary"
      : value === "qualified"
        ? "accent"
        : value === "proposal"
          ? "primary"
          : value === "won"
            ? "success"
            : "neutral";

export const priorityTone = (value: Priority): Tone =>
  value === "urgent" ? "danger" : value === "high" ? "warning" : value === "medium" ? "info" : "neutral";

export const projectStatusTone = (value: ProjectStatus): Tone =>
  value === "active" ? "success" : value === "planning" ? "info" : value === "on_hold" ? "warning" : "neutral";

export const projectHealthTone = (value: ProjectHealth): Tone =>
  value === "on_track" ? "success" : value === "watch" ? "warning" : "danger";

export const taskStatusTone = (value: TaskStatus): Tone =>
  value === "backlog"
    ? "neutral"
    : value === "todo"
      ? "info"
      : value === "in_progress"
        ? "primary"
        : value === "review"
          ? "accent"
          : value === "blocked"
            ? "danger"
            : "success";

export const runStatusTone = (value: RunStatus): Tone =>
  value === "succeeded"
    ? "success"
    : value === "failed"
      ? "danger"
      : value === "running"
        ? "info"
        : value === "waiting_approval"
          ? "warning"
          : "neutral";

export const stepStatusTone = (value: StepStatus): Tone =>
  value === "success"
    ? "success"
    : value === "failed"
      ? "danger"
      : value === "running"
        ? "info"
        : value === "waiting_approval"
          ? "warning"
          : "neutral";

export const agentStatusTone = (value: AgentStatus): Tone =>
  value === "online"
    ? "success"
    : value === "idle"
      ? "info"
      : value === "degraded"
        ? "warning"
        : value === "offline"
          ? "danger"
          : "neutral";

export const integrationStatusTone = (value: IntegrationStatus): Tone =>
  value === "connected" ? "success" : value === "degraded" ? "warning" : value === "action_required" ? "danger" : "neutral";

export const integrationHealthTone = (value: "healthy" | "warning" | "critical" | "unknown"): Tone =>
  value === "healthy" ? "success" : value === "warning" ? "warning" : value === "critical" ? "danger" : "neutral";

export const approvalStatusTone = (value: ApprovalStatus): Tone =>
  value === "approved" ? "success" : value === "rejected" ? "danger" : value === "changes_requested" ? "info" : "warning";

export const riskTone = (value: RiskLevel): Tone =>
  value === "critical" ? "danger" : value === "high" ? "warning" : value === "medium" ? "info" : "neutral";

export const serviceStatusTone = (value: ServiceStatus): Tone =>
  value === "operational"
    ? "success"
    : value === "degraded"
      ? "warning"
      : value === "down"
        ? "danger"
        : "neutral";

export const workflowStatusTone = (value: "active" | "paused" | "draft"): Tone =>
  value === "active" ? "success" : value === "paused" ? "warning" : "neutral";

export const milestoneTone = (value: Milestone["status"]): Tone =>
  value === "done" ? "success" : value === "in_progress" ? "primary" : value === "blocked" ? "danger" : "neutral";

export const templateStatusTone = (value: "approved" | "pending" | "rejected"): Tone =>
  value === "approved" ? "success" : value === "pending" ? "warning" : "danger";

export const messageStatusTone = (
  value: "received" | "sent" | "delivered" | "read" | "failed" | "draft",
): Tone =>
  value === "delivered" || value === "read"
    ? "success"
    : value === "failed"
      ? "danger"
      : value === "draft"
        ? "warning"
        : value === "received"
          ? "info"
          : "neutral";

export const threadStatusTone = (value: "open" | "pending" | "closed"): Tone =>
  value === "open" ? "info" : value === "pending" ? "warning" : "neutral";
