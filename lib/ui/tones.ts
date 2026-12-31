import type { BadgeTone } from "@/components/ui/badge";
import type {
  ActivityStatus,
  AgentStatus,
  ApprovalRisk,
  ApprovalStatus,
  AttendanceStatus,
  AuditResult,
  EmployeeStatus,
  InquiryPriority,
  InquiryStatus,
  ProjectStatus,
  TaskPriority,
  TaskStatus,
  WaMessageStatus,
  WorkflowRunStatus,
  WorkflowStepStatus,
  IntegrationStatus,
  HealthStatus,
} from "@/lib/domain/types";

// Status colours: emerald = success/healthy, amber = warning/pending,
// soft red = error/failed, lavender = informational, blue = in-progress.
export const EMPLOYEE_STATUS_TONE: Record<EmployeeStatus, BadgeTone> = {
  active: "success",
  on_leave: "warn",
  probation: "progress",
  inactive: "neutral",
};

export const ATTENDANCE_TONE: Record<AttendanceStatus, BadgeTone> = {
  present: "success",
  late: "warn",
  absent: "danger",
  leave: "info",
  remote: "outline",
};

export const INQUIRY_STATUS_TONE: Record<InquiryStatus, BadgeTone> = {
  new: "info",
  in_progress: "progress",
  waiting: "warn",
  resolved: "success",
  closed: "neutral",
};

export const PRIORITY_TONE: Record<InquiryPriority | TaskPriority, BadgeTone> = {
  low: "neutral",
  medium: "outline",
  high: "warn",
  urgent: "danger",
};

export const PROJECT_STATUS_TONE: Record<ProjectStatus, BadgeTone> = {
  planning: "info",
  active: "progress",
  on_hold: "warn",
  at_risk: "danger",
  completed: "success",
};

export const TASK_STATUS_TONE: Record<TaskStatus, BadgeTone> = {
  backlog: "neutral",
  todo: "outline",
  in_progress: "progress",
  review: "warn",
  done: "success",
};

export const TASK_STATUS_LABEL: Record<TaskStatus, string> = {
  backlog: "Backlog",
  todo: "To do",
  in_progress: "In progress",
  review: "Review",
  done: "Done",
};

export const WA_MESSAGE_TONE: Record<WaMessageStatus, BadgeTone> = {
  queued: "neutral",
  sent: "progress",
  delivered: "success",
  read: "success",
  failed: "danger",
};

export const RUN_STATUS_TONE: Record<WorkflowRunStatus, BadgeTone> = {
  success: "success",
  failed: "danger",
  running: "progress",
  queued: "neutral",
  retrying: "warn",
  cancelled: "neutral",
};

export const STEP_STATUS_TONE: Record<WorkflowStepStatus, BadgeTone> = {
  success: "success",
  failed: "danger",
  running: "progress",
  pending: "neutral",
  skipped: "outline",
  retrying: "warn",
};

export const AGENT_STATUS_TONE: Record<AgentStatus, BadgeTone> = {
  active: "success",
  idle: "neutral",
  paused: "warn",
  error: "danger",
};

export const APPROVAL_STATUS_TONE: Record<ApprovalStatus, BadgeTone> = {
  pending: "warn",
  approved: "success",
  rejected: "danger",
};

export const RISK_TONE: Record<ApprovalRisk, BadgeTone> = {
  low: "neutral",
  medium: "warn",
  high: "danger",
};

export const AUDIT_RESULT_TONE: Record<AuditResult, BadgeTone> = {
  success: "success",
  denied: "warn",
  blocked: "warn",
  failed: "danger",
  attempted: "info",
};

export const ACTIVITY_STATUS_TONE: Record<ActivityStatus, BadgeTone> = {
  success: "success",
  warning: "warn",
  error: "danger",
  info: "info",
};

export const INTEGRATION_STATUS_TONE: Record<IntegrationStatus, BadgeTone> = {
  connected: "success",
  degraded: "warn",
  not_configured: "neutral",
  error: "danger",
};

export const INTEGRATION_STATUS_LABEL: Record<IntegrationStatus, string> = {
  connected: "Connected",
  degraded: "Degraded",
  not_configured: "Not configured",
  error: "Error",
};

export const HEALTH_TONE: Record<HealthStatus, BadgeTone> = {
  healthy: "success",
  degraded: "warn",
  unhealthy: "danger",
  unknown: "neutral",
};

export const HEALTH_LABEL: Record<HealthStatus, string> = {
  healthy: "Healthy",
  degraded: "Degraded",
  unhealthy: "Unhealthy",
  unknown: "Unknown",
};
