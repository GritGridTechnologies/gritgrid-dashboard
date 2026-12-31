export type ID = string;

/* ---------- Employees ---------- */
export type EmployeeStatus = "active" | "on_leave" | "probation" | "inactive";
export type EmploymentType = "full_time" | "part_time" | "contract" | "intern";

export type Employee = {
  id: ID;
  name: string;
  email: string;
  phone: string;
  role: string;
  department: string;
  status: EmployeeStatus;
  employmentType: EmploymentType;
  location: string;
  joinedAt: string;
  managerId?: ID;
  managerName?: string;
};

/* ---------- Attendance (read-only) ---------- */
export type AttendanceStatus = "present" | "late" | "absent" | "leave" | "remote";
export type AttendanceRecord = {
  id: ID;
  employeeId: ID;
  employeeName: string;
  department: string;
  date: string; // YYYY-MM-DD
  status: AttendanceStatus;
  checkIn: string | null;
  checkOut: string | null;
  workedMinutes: number | null;
  note?: string;
};
export type AttendanceDaySummary = {
  date: string;
  present: number;
  late: number;
  absent: number;
  leave: number;
  remote: number;
  total: number;
};

/* ---------- WhatsApp ---------- */
export type WaConversation = {
  id: ID;
  contactName: string;
  phone: string;
  status: "open" | "pending" | "resolved";
  unread: number;
  lastMessageAt: string;
  lastMessagePreview: string;
  assignedTo: string | null;
  tags: string[];
};
export type WaMessageStatus = "queued" | "sent" | "delivered" | "read" | "failed";
export type WaMessage = {
  id: ID;
  conversationId: ID;
  direction: "inbound" | "outbound";
  body: string;
  status: WaMessageStatus;
  timestamp: string;
  templateName?: string;
};
export type WaTemplate = {
  id: ID;
  name: string;
  category: "utility" | "marketing" | "authentication";
  language: string;
  status: "approved" | "pending" | "rejected" | "paused";
  body: string;
  variables: string[];
};

/* ---------- Inquiries ---------- */
export type InquirySource = "website" | "whatsapp" | "email" | "referral" | "phone";
export type InquiryStatus = "new" | "in_progress" | "waiting" | "resolved" | "closed";
export type InquiryPriority = "low" | "medium" | "high";
export type InquiryNote = { id: ID; author: string; createdAt: string; body: string };
export type Inquiry = {
  id: ID;
  ref: string;
  contactName: string;
  company: string | null;
  email: string;
  phone: string;
  source: InquirySource;
  subject: string;
  message: string;
  status: InquiryStatus;
  priority: InquiryPriority;
  assigneeId: ID | null;
  assigneeName: string | null;
  createdAt: string;
  updatedAt: string;
  notes: InquiryNote[];
};

/* ---------- Projects ---------- */
export type ProjectStatus = "planning" | "active" | "on_hold" | "at_risk" | "completed";
export type Milestone = { id: ID; name: string; dueDate: string; status: "done" | "in_progress" | "pending" | "overdue" };
export type Project = {
  id: ID;
  code: string;
  name: string;
  client: string;
  status: ProjectStatus;
  ownerId: ID;
  ownerName: string;
  progress: number;
  startDate: string;
  targetDate: string;
  description: string;
  milestones: Milestone[];
};

/* ---------- Tasks ---------- */
export type TaskStatus = "backlog" | "todo" | "in_progress" | "review" | "done";
export type TaskPriority = "low" | "medium" | "high" | "urgent";
export type Task = {
  id: ID;
  key: string;
  title: string;
  description: string;
  projectId: ID;
  projectName: string;
  status: TaskStatus;
  priority: TaskPriority;
  assigneeId: ID | null;
  assigneeName: string | null;
  dueDate: string;
  createdAt: string;
  updatedAt: string;
  tags: string[];
};

/* ---------- Orchestration (Techie) ---------- */
export type WorkflowStepStatus = "success" | "failed" | "running" | "pending" | "skipped" | "retrying";
export type WorkflowStep = {
  id: ID;
  name: string;
  status: WorkflowStepStatus;
  attempt: number;
  durationMs: number | null;
  startedAt: string | null;
  error: string | null;
};
export type WorkflowRunStatus = "success" | "failed" | "running" | "queued" | "retrying" | "cancelled";
export type WorkflowRun = {
  id: ID;
  workflowName: string;
  trigger: string;
  queue: string;
  status: WorkflowRunStatus;
  startedAt: string;
  finishedAt: string | null;
  durationMs: number | null;
  attempts: number;
  error: string | null;
  steps: WorkflowStep[];
};

/* ---------- AI Agents ---------- */
export type AgentStatus = "active" | "idle" | "paused" | "error";
export type AgentRun = {
  id: ID;
  startedAt: string;
  status: "success" | "failed" | "running";
  durationMs: number;
};
export type Agent = {
  id: ID;
  name: string;
  purpose: string;
  status: AgentStatus;
  model: string;
  capabilities: string[];
  owner: string;
  lastRunAt: string | null;
  runs: AgentRun[];
  metrics: {
    runs7d: number;
    successRate: number;
    avgLatencyMs: number;
    volume7d: number;
    /** null when billing/cost data is not reported by the backend. */
    costInr7d: number | null;
  };
};

/* ---------- Approvals ---------- */
export type ApprovalRisk = "low" | "medium" | "high";
export type ApprovalStatus = "pending" | "approved" | "rejected";
export type Approval = {
  id: ID;
  ref: string;
  title: string;
  type: string;
  module: string;
  requesterName: string;
  requesterRole: string;
  risk: ApprovalRisk;
  details: string;
  submittedAt: string;
  status: ApprovalStatus;
  decidedAt: string | null;
  decidedBy: string | null;
  decisionReason: string | null;
};

/* ---------- Audit + Activity ---------- */
export type AuditResult = "success" | "denied" | "failed" | "blocked" | "attempted";
export type AuditLogEntry = {
  id: ID;
  timestamp: string;
  actorName: string;
  actorRole: string;
  action: string;
  module: string;
  entity: string;
  result: AuditResult;
  ip: string | null;
  metadata: Record<string, unknown>;
  /** "log-only" entries were written to structured server logs by this process and are not durably persisted. */
  persistence?: "backend" | "log-only";
};

export type ActivityStatus = "success" | "warning" | "error" | "info";
export type ActivityEvent = {
  id: ID;
  timestamp: string;
  actorName: string;
  actorRole: string;
  module: string;
  action: string;
  entity: string;
  status: ActivityStatus;
  detail: string;
};

/* ---------- Settings ---------- */
export type CompanySettings = {
  company: {
    legalName: string;
    displayName: string;
    domain: string;
    timezone: string;
    currency: string;
    supportEmail: string;
    phone: string;
    address: string;
  };
  notifications: {
    approvalRequests: boolean;
    workflowFailures: boolean;
    inquiryAssignment: boolean;
    attendanceAnomalies: boolean;
    weeklyDigest: boolean;
    digestRecipients: string;
  };
  security: {
    sessionTimeoutMinutes: number;
    requireMfa: boolean;
    ipAllowlistEnabled: boolean;
    auditRetentionDays: number;
  };
};

/* ---------- Integrations / Health ---------- */
export type IntegrationStatus = "connected" | "degraded" | "not_configured" | "error";
export type Integration = {
  id: ID;
  name: string;
  category: string;
  status: IntegrationStatus;
  detail: string;
  lastCheckedAt: string;
  lastSyncAt: string | null;
  requiredEnvNames: string[];
  guidance: string;
};

export type HealthStatus = "healthy" | "degraded" | "unhealthy" | "unknown";
export type ServiceCheck = {
  name: string;
  status: HealthStatus;
  detail: string;
  latencyMs: number | null;
  checkedAt: string;
  evidence: string;
};
