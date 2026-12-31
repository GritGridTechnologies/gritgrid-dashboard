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

export const EMPLOYEE_STATUS_TONE: Record<EmployeeStatus, BadgeTone> = {
  active: "brand",
  on_leave: "warn",
  probation: "navy",
  inactive: "neutral",
};

export const ATTENDANCE_TONE: Record<AttendanceStatus, BadgeTone> = {
  present: "brand",
  late: "warn",
  absent: "danger",
  leave: "navy",
  remote: "outline",
};

export const INQUIRY_STATUS_TONE: Record<InquiryStatus, BadgeTone> = {
  new: "navy",
  in_progress: "brand",
  waiting: "warn",
  resolved: "neutral",
  closed: "neutral",
};

export const PRIORITY_TONE: Record<InquiryPriority | TaskPriority, BadgeTone> = {
  low: "neutral",
  medium: "outline",
  high: "warn",
  urgent: "danger",
};

export const PROJECT_STATUS_TONE: Record<ProjectStatus, BadgeTone> = {
  planning: "navy",
  active: "brand",
  on_hold: "neutral",
  at_risk: "danger",
  completed: "outline",
};

export const TASK_STATUS_TONE: Record<TaskStatus, BadgeTone> = {
  backlog: "neutral",
  todo: "outline",
  in_progress: "brand",
  review: "warn",
  done: "neutral",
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
  sent: "navy",
  delivered: "brand",
  read: "brand",
  failed: "danger",
};

export const RUN_STATUS_TONE: Record<WorkflowRunStatus, BadgeTone> = {
  success: "brand",
  failed: "danger",
  running: "navy",
  queued: "neutral",
  retrying: "warn",
  cancelled: "neutral",
};

export const STEP_STATUS_TONE: Record<WorkflowStepStatus, BadgeTone> = {
  success: "brand",
  failed: "danger",
  running: "navy",
  pending: "neutral",
  skipped: "outline",
  retrying: "warn",
};

export const AGENT_STATUS_TONE: Record<AgentStatus, BadgeTone> = {
  active: "brand",
  idle: "neutral",
  paused: "warn",
  error: "danger",
};

export const APPROVAL_STATUS_TONE: Record<ApprovalStatus, BadgeTone> = {
  pending: "warn",
  approved: "brand",
  rejected: "danger",
};

export const RISK_TONE: Record<ApprovalRisk, BadgeTone> = {
  low: "neutral",
  medium: "warn",
  high: "danger",
};

export const AUDIT_RESULT_TONE: Record<AuditResult, BadgeTone> = {
  success: "brand",
  denied: "warn",
  blocked: "warn",
  failed: "danger",
};

export const ACTIVITY_STATUS_TONE: Record<ActivityStatus, BadgeTone> = {
  success: "brand",
  warning: "warn",
  error: "danger",
  info: "navy",
};

export const INTEGRATION_STATUS_TONE: Record<IntegrationStatus, BadgeTone> = {
  connected: "brand",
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
  healthy: "brand",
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
