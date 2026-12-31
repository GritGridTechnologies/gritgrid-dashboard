export type ModuleId =
  | "overview"
  | "activity"
  | "employees"
  | "attendance"
  | "whatsapp"
  | "inquiries"
  | "projects"
  | "tasks"
  | "orchestration"
  | "agents"
  | "integrations"
  | "system-health"
  | "approvals"
  | "audit-logs"
  | "settings";

export type ResultTone = "success" | "failed" | "pending" | "denied";

/* Employees */
export type EmployeeStatus = "active" | "probation" | "on_leave" | "inactive";

export interface Employee {
  id: string;
  code: string;
  name: string;
  roleTitle: string;
  department: string;
  status: EmployeeStatus;
  joinedAt: string;
  managerId: string | null;
  workMode: "onsite" | "hybrid" | "remote";
  location: string;
}

/* Attendance */
export type AttendanceStatus = "present" | "late" | "absent" | "leave";

export interface AttendanceRecord {
  id: string;
  employeeId: string;
  date: string;
  status: AttendanceStatus;
  checkIn: string | null;
  checkOut: string | null;
  note: string | null;
}

/* Company Activity */
export interface ActivityEvent {
  id: string;
  at: string;
  module: ModuleId;
  actorName: string;
  actorRole: string;
  action: string;
  targetType: string;
  targetId: string;
  targetLabel: string;
  result: ResultTone;
  auditRef: string | null;
  summary: string;
}

/* Inquiries */
export type InquirySource = "website" | "whatsapp" | "phone" | "walk_in" | "referral" | "email";
export type InquiryStatus = "new" | "contacted" | "qualified" | "proposal" | "won" | "lost";
export type Priority = "low" | "medium" | "high" | "urgent";

export interface InquiryNote {
  id: string;
  at: string;
  authorName: string;
  body: string;
}

export interface Inquiry {
  id: string;
  code: string;
  subject: string;
  contactLabel: string;
  source: InquirySource;
  status: InquiryStatus;
  priority: Priority;
  ownerId: string | null;
  createdAt: string;
  updatedAt: string;
  nextFollowUpAt: string | null;
  summary: string;
  notes: InquiryNote[];
  tags: string[];
}

/* Projects */
export type ProjectStatus = "planning" | "active" | "on_hold" | "completed";
export type ProjectHealth = "on_track" | "watch" | "blocked";

export interface Milestone {
  id: string;
  name: string;
  dueDate: string;
  status: "done" | "in_progress" | "planned" | "blocked";
}

export interface Project {
  id: string;
  code: string;
  name: string;
  summary: string;
  status: ProjectStatus;
  health: ProjectHealth;
  progress: number;
  ownerId: string;
  ownerName: string;
  startDate: string;
  targetDate: string;
  milestones: Milestone[];
  tags: string[];
}

/* Tasks */
export type TaskStatus = "backlog" | "todo" | "in_progress" | "review" | "blocked" | "done";

export interface Task {
  id: string;
  code: string;
  title: string;
  description: string;
  projectId: string | null;
  projectName: string | null;
  status: TaskStatus;
  priority: Priority;
  assigneeId: string | null;
  assigneeName: string | null;
  dueDate: string | null;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

/* Orchestration */
export type RunStatus = "queued" | "running" | "succeeded" | "failed" | "waiting_approval" | "cancelled";
export type StepStatus = "success" | "failed" | "running" | "pending" | "skipped" | "waiting_approval";

export interface RunStep {
  id: string;
  name: string;
  agentId: string | null;
  agentName: string | null;
  status: StepStatus;
  startedAt: string | null;
  durationMs: number | null;
  attempt: number;
  note: string | null;
  outputSummary: string | null;
}

export interface WorkflowRun {
  id: string;
  workflowId: string;
  status: RunStatus;
  triggerLabel: string;
  startedAt: string;
  finishedAt: string | null;
  durationMs: number | null;
  attempts: number;
  currentStepName?: string;
  steps: RunStep[];
}

export interface Workflow {
  id: string;
  name: string;
  description: string;
  triggerType: "schedule" | "webhook" | "event" | "manual";
  triggerDetail: string;
  status: "active" | "paused" | "draft";
  approvalGate: boolean;
  queue: string;
  lastRunAt: string | null;
  runIds: string[];
}

export interface QueueSummary {
  id: string;
  name: string;
  depth: number;
  inFlight: number;
  failed24h: number;
  paused: boolean;
  consumers: number;
}

/* AI Agents */
export type AgentStatus = "online" | "idle" | "degraded" | "offline" | "disabled";

export interface AgentTool {
  name: string;
  access: "read" | "write" | "approval_required";
}

export interface Agent {
  id: string;
  name: string;
  role: string;
  purpose: string;
  status: AgentStatus;
  enabled: boolean;
  runtimeLabel: string;
  capabilities: string[];
  tools: AgentTool[];
  workflowIds: string[];
  lastHeartbeatAt: string;
  recentRuns: { runId: string; workflowName: string; status: RunStatus; at: string }[];
}

/* Integrations */
export type IntegrationStatus = "connected" | "degraded" | "disconnected" | "action_required";

export interface Integration {
  id: string;
  name: string;
  category: string;
  description: string;
  status: IntegrationStatus;
  health: "healthy" | "warning" | "critical" | "unknown";
  lastSyncAt: string | null;
  authMode: string;
  scopes: string[];
  note: string | null;
}

/* Approvals */
export type ApprovalStatus = "pending" | "approved" | "rejected" | "changes_requested";
export type RiskLevel = "low" | "medium" | "high" | "critical";

export interface Approval {
  id: string;
  code: string;
  title: string;
  type: string;
  requesterName: string;
  requesterRole: string;
  requestedAt: string;
  risk: RiskLevel;
  status: ApprovalStatus;
  summary: string;
  capability: string;
  details: { label: string; value: string }[];
  diff: { label: string; before: string; after: string }[];
}

/* Audit */
export interface AuditEntry {
  id: string;
  auditRef: string;
  at: string;
  actorName: string;
  actorRole: string;
  action: string;
  module: string;
  targetType: string;
  targetId: string;
  targetLabel: string;
  result: ResultTone;
  metadata: { label: string; value: string }[];
  before: string | null;
  after: string | null;
}

/* WhatsApp */
export type WaMessageStatus = "received" | "sent" | "delivered" | "read" | "failed" | "draft";

export interface WaMessage {
  id: string;
  direction: "inbound" | "outbound";
  at: string;
  body: string;
  status: WaMessageStatus;
  templateName: string | null;
  actorName: string | null;
}

export interface WaThread {
  id: string;
  contactLabel: string;
  contactRef: string;
  status: "open" | "pending" | "closed";
  assigneeName: string | null;
  unread: number;
  lastAt: string;
  tags: string[];
  messages: WaMessage[];
}

export interface WaTemplate {
  id: string;
  name: string;
  category: "utility" | "marketing" | "authentication" | "service";
  status: "approved" | "pending" | "rejected";
  language: string;
  updatedAt: string;
  bodyPreview: string;
}

/* System Health */
export type ServiceStatus = "operational" | "degraded" | "down" | "unknown" | "not_instrumented";

export interface ServiceCheck {
  id: string;
  name: string;
  kind: "app" | "api" | "database" | "queue" | "integration" | "observability";
  source: "live" | "preview" | "not_instrumented";
  status: ServiceStatus;
  detail: string;
  latencyMs: number | null;
  httpStatus: number | null;
  lastCheckedAt: string | null;
}

export interface BackendSnapshot {
  configured: boolean;
  reachable: boolean;
  health: { status: string; api: string; database: string } | null;
  info: { service: string; version: string; status: string } | null;
  error: string | null;
  latencyMs: number | null;
  httpStatus: number | null;
  checkedAt: string;
}

export interface Incident {
  id: string;
  severity: "info" | "warning" | "critical";
  title: string;
  detail: string;
  at: string;
  source: "live" | "preview";
}

export interface SystemSnapshot {
  backend: BackendSnapshot;
  services: ServiceCheck[];
  incidents: Incident[];
  checkedAt: string;
}

/* Settings */
export interface WorkspaceSettings {
  workspaceName: string;
  timezone: string;
  businessHours: string;
  weekStart: "monday" | "sunday";
  language: string;
}

/* Overview */
export interface OverviewKpi {
  id: string;
  label: string;
  value: string;
  hint: string;
  href: string;
  tone: "neutral" | "primary" | "accent" | "success" | "warning" | "danger" | "info";
}

export interface OverviewData {
  system: SystemSnapshot;
  previewDate: string;
  kpis: OverviewKpi[];
  attendance: { date: string; total: number; present: number; late: number; absent: number; leave: number };
  pipeline: { status: InquiryStatus; count: number }[];
  projectHealth: { health: ProjectHealth; count: number }[];
  taskLoad: { status: TaskStatus; count: number }[];
  recentActivity: ActivityEvent[];
  pendingApprovals: Approval[];
  integrations: Integration[];
}
