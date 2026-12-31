import { z } from "zod";
import {
  bool,
  enumOf,
  intInRange,
  metadataRecord,
  nullableNum,
  nullableText,
  num,
  optionalText,
  requiredId,
  requiredText,
  text,
  timestamp,
} from "@/lib/contracts/common";

/**
 * Runtime contracts for every module endpoint. Field names mirror the
 * existing dashboard domain types in lib/domain/types.ts.
 */

/* ---------- Employees ---------- */
export const employeeSchema = z.object({
  id: requiredId(),
  name: requiredText(),
  email: text(""),
  phone: text(""),
  role: text(""),
  department: requiredText(),
  status: enumOf(["active", "on_leave", "probation", "inactive"] as const, "active"),
  employmentType: enumOf(["full_time", "part_time", "contract", "intern"] as const, "full_time"),
  location: text(""),
  joinedAt: timestamp(),
  managerId: optionalText(),
  managerName: optionalText(),
});

/* ---------- Attendance (read-only) ---------- */
export const attendanceRecordSchema = z.object({
  id: requiredId(),
  employeeId: requiredId(),
  employeeName: text(""),
  department: text(""),
  date: requiredText(),
  status: enumOf(["present", "late", "absent", "leave", "remote"] as const, "present"),
  checkIn: nullableText(),
  checkOut: nullableText(),
  workedMinutes: nullableNum(),
  note: optionalText(),
});

/* ---------- WhatsApp ---------- */
export const waConversationSchema = z.object({
  id: requiredId(),
  contactName: requiredText(),
  phone: text(""),
  status: enumOf(["open", "pending", "resolved"] as const, "open"),
  unread: intInRange(0, 100_000, 0),
  lastMessageAt: timestamp(),
  lastMessagePreview: text(""),
  assignedTo: nullableText(),
  tags: z.array(z.string()).catch([]),
});

export const waMessageSchema = z.object({
  id: requiredId(),
  conversationId: requiredId(),
  direction: enumOf(["inbound", "outbound"] as const, "inbound"),
  body: text(""),
  status: enumOf(["queued", "sent", "delivered", "read", "failed"] as const, "sent"),
  timestamp: timestamp(),
  templateName: optionalText(),
});

export const waTemplateSchema = z.object({
  id: requiredId(),
  name: requiredText(),
  category: enumOf(["utility", "marketing", "authentication"] as const, "utility"),
  language: text("en"),
  status: enumOf(["approved", "pending", "rejected", "paused"] as const, "pending"),
  body: requiredText(),
  variables: z.array(z.string()).catch([]),
});

/* ---------- Inquiries ---------- */
export const inquiryNoteSchema = z.object({
  id: text(""),
  author: text("Unknown"),
  createdAt: timestamp(),
  body: text(""),
});

export const inquirySchema = z.object({
  id: requiredId(),
  ref: text(""),
  contactName: text(""),
  company: nullableText(),
  email: text(""),
  phone: text(""),
  source: enumOf(["website", "whatsapp", "email", "referral", "phone"] as const, "website"),
  subject: requiredText(),
  message: text(""),
  status: enumOf(["new", "in_progress", "waiting", "resolved", "closed"] as const, "new"),
  priority: enumOf(["low", "medium", "high"] as const, "medium"),
  assigneeId: nullableText(),
  assigneeName: nullableText(),
  createdAt: timestamp(),
  updatedAt: timestamp(),
  notes: z.array(inquiryNoteSchema).catch([]),
});

/* ---------- Projects ---------- */
export const milestoneSchema = z.object({
  id: text(""),
  name: text(""),
  dueDate: timestamp(),
  status: enumOf(["done", "in_progress", "pending", "overdue"] as const, "pending"),
});

export const projectSchema = z.object({
  id: requiredId(),
  code: text(""),
  name: requiredText(),
  client: text(""),
  status: enumOf(["planning", "active", "on_hold", "at_risk", "completed"] as const, "planning"),
  ownerId: text(""),
  ownerName: text(""),
  progress: intInRange(0, 100, 0),
  startDate: timestamp(),
  targetDate: timestamp(),
  description: text(""),
  milestones: z.array(milestoneSchema).catch([]),
});

/* ---------- Tasks ---------- */
export const taskSchema = z.object({
  id: requiredId(),
  key: text(""),
  title: requiredText(),
  description: text(""),
  projectId: text(""),
  projectName: text(""),
  status: enumOf(["backlog", "todo", "in_progress", "review", "done"] as const, "todo"),
  priority: enumOf(["low", "medium", "high", "urgent"] as const, "medium"),
  assigneeId: nullableText(),
  assigneeName: nullableText(),
  dueDate: timestamp(),
  createdAt: timestamp(),
  updatedAt: timestamp(),
  tags: z.array(z.string()).catch([]),
});

/* ---------- Orchestration ---------- */
export const workflowStepSchema = z.object({
  id: text(""),
  name: text("Step"),
  status: enumOf(["success", "failed", "running", "pending", "skipped", "retrying"] as const, "pending"),
  attempt: intInRange(0, 10_000, 1),
  durationMs: nullableNum(),
  startedAt: nullableText(),
  error: nullableText(),
});

export const workflowRunSchema = z.object({
  id: requiredId(),
  workflowName: requiredText(),
  trigger: text(""),
  queue: text("default"),
  status: enumOf(["success", "failed", "running", "queued", "retrying", "cancelled"] as const, "queued"),
  startedAt: timestamp(),
  finishedAt: nullableText(),
  durationMs: nullableNum(),
  attempts: intInRange(0, 10_000, 1),
  error: nullableText(),
  steps: z.array(workflowStepSchema).catch([]),
});

/* ---------- AI agents ---------- */
export const agentRunSchema = z.object({
  id: text(""),
  startedAt: timestamp(),
  status: enumOf(["success", "failed", "running"] as const, "success"),
  durationMs: num(0),
});

export const agentMetricsSchema = z
  .object({
    runs7d: intInRange(0, 10_000_000, 0),
    successRate: num(0),
    avgLatencyMs: num(0),
    volume7d: num(0),
    costInr7d: nullableNum(),
  })
  .catch({ runs7d: 0, successRate: 0, avgLatencyMs: 0, volume7d: 0, costInr7d: null });

export const agentSchema = z.object({
  id: requiredId(),
  name: requiredText(),
  purpose: text(""),
  status: enumOf(["active", "idle", "paused", "error"] as const, "idle"),
  model: text(""),
  capabilities: z.array(z.string()).catch([]),
  owner: text(""),
  lastRunAt: nullableText(),
  runs: z.array(agentRunSchema).catch([]),
  metrics: agentMetricsSchema,
});

/* ---------- Approvals ---------- */
export const approvalSchema = z.object({
  id: requiredId(),
  ref: text(""),
  title: requiredText(),
  type: text(""),
  module: text(""),
  requesterName: text(""),
  requesterRole: text(""),
  risk: enumOf(["low", "medium", "high"] as const, "medium"),
  details: text(""),
  submittedAt: timestamp(),
  status: enumOf(["pending", "approved", "rejected"] as const, "pending"),
  decidedAt: nullableText(),
  decidedBy: nullableText(),
  decisionReason: nullableText(),
});

/* ---------- Audit + activity ---------- */
export const auditLogEntrySchema = z.object({
  id: requiredId(),
  timestamp: timestamp(),
  actorName: text("Unknown"),
  actorRole: text(""),
  action: requiredText(),
  module: text(""),
  entity: text(""),
  result: enumOf(["success", "denied", "failed", "blocked"] as const, "success"),
  ip: nullableText(),
  metadata: metadataRecord(),
});

export const activityEventSchema = z.object({
  id: requiredId(),
  timestamp: timestamp(),
  actorName: text("Unknown"),
  actorRole: text(""),
  module: text(""),
  action: requiredText(),
  entity: text(""),
  status: enumOf(["success", "warning", "error", "info"] as const, "info"),
  detail: text(""),
});

/* ---------- Settings ---------- */
export const companySettingsSchema = z.object({
  company: z.object({
    legalName: text(""),
    displayName: text(""),
    domain: text(""),
    timezone: text(""),
    currency: text("INR"),
    supportEmail: text(""),
    phone: text(""),
    address: text(""),
  }),
  notifications: z.object({
    approvalRequests: bool(false),
    workflowFailures: bool(false),
    inquiryAssignment: bool(false),
    attendanceAnomalies: bool(false),
    weeklyDigest: bool(false),
    digestRecipients: text(""),
  }),
  security: z.object({
    sessionTimeoutMinutes: intInRange(5, 480, 30),
    requireMfa: bool(false),
    ipAllowlistEnabled: bool(false),
    auditRetentionDays: intInRange(30, 3650, 365),
  }),
});

/* ---------- Integrations (proposed contract) ---------- */
export const integrationSchema = z.object({
  id: requiredId(),
  name: requiredText(),
  category: text(""),
  status: enumOf(["connected", "degraded", "not_configured", "error"] as const, "not_configured"),
  detail: text(""),
  lastCheckedAt: timestamp(),
  lastSyncAt: nullableText(),
  requiredEnvNames: z.array(z.string()).catch([]),
  guidance: text(""),
});
