import "server-only";
import { cache } from "react";
import { ENDPOINTS } from "@/lib/backend/endpoints";
import type {
  ActivityEvent,
  Agent,
  Approval,
  AttendanceRecord,
  AuditLogEntry,
  CompanySettings,
  Employee,
  Inquiry,
  Project,
  Task,
  WaConversation,
  WaMessage,
  WaTemplate,
  WorkflowRun,
} from "@/lib/domain/types";
import type { Sourced } from "@/lib/services/types";
import { parseList, parseObject, type ParseResult } from "@/lib/contracts/common";
import {
  activityEventSchema,
  agentSchema,
  approvalSchema,
  attendanceRecordSchema,
  auditLogEntrySchema,
  companySettingsSchema,
  employeeSchema,
  inquirySchema,
  projectSchema,
  taskSchema,
  waConversationSchema,
  waMessageSchema,
  waTemplateSchema,
  workflowRunSchema,
} from "@/lib/contracts/modules";
import { readModule } from "@/lib/services/read";
import { previewEmployees } from "@/lib/preview/employees";
import { previewAttendance } from "@/lib/preview/attendance";
import { previewWhatsAppConversations, previewWhatsAppMessages, previewWhatsAppTemplates } from "@/lib/preview/whatsapp";
import { previewInquiries } from "@/lib/preview/inquiries";
import { previewProjects } from "@/lib/preview/projects";
import { previewTasks } from "@/lib/preview/tasks";
import { previewWorkflowRuns } from "@/lib/preview/orchestration";
import { previewAgents } from "@/lib/preview/agents";
import { previewApprovals } from "@/lib/preview/approvals";
import { previewActivity, previewAuditLogs, previewSettings } from "@/lib/preview/governance";
import { redactValue } from "@/lib/security/redact";

/**
 * Module data services. Each goes through the shared read pipeline:
 * session resolution, read capability check, backend GET, runtime contract
 * validation, and clearly-labelled preview fallback with provenance metadata.
 */

function mapList<T, U>(result: ParseResult<T[]>, fn: (items: T[]) => U[]): ParseResult<U[]> {
  return result.ok ? { ok: true, data: fn(result.data), dropped: result.dropped } : result;
}

/* ---------- Employees ---------- */
export const getEmployees = cache(async (): Promise<Sourced<Employee[]>> =>
  readModule<Employee[]>({
    endpoint: ENDPOINTS.employees,
    capability: "employees:view",
    contract: (raw) => parseList(employeeSchema, raw),
    fallback: previewEmployees,
    schemaNote: "array of employee records with id, name, department",
  }),
);

/* ---------- Attendance (read-only) ---------- */
export const getAttendance = cache(async (): Promise<Sourced<AttendanceRecord[]>> =>
  readModule<AttendanceRecord[]>({
    endpoint: ENDPOINTS.attendance,
    capability: "attendance:view",
    contract: (raw) => parseList(attendanceRecordSchema, raw),
    fallback: () => previewAttendance(),
    schemaNote: "array of attendance records with id, employeeId, date, status",
  }),
);

/* ---------- WhatsApp ---------- */
export const getWhatsAppConversations = cache(async (): Promise<Sourced<WaConversation[]>> =>
  readModule<WaConversation[]>({
    endpoint: ENDPOINTS.whatsappConversations,
    capability: "whatsapp:view",
    contract: (raw) => parseList(waConversationSchema, raw),
    fallback: () => previewWhatsAppConversations(),
    schemaNote: "array of conversations with id, contactName, status",
  }),
);

export const getWhatsAppMessages = cache(async (): Promise<Sourced<WaMessage[]>> =>
  readModule<WaMessage[]>({
    endpoint: ENDPOINTS.whatsappMessages,
    capability: "whatsapp:view",
    contract: (raw) => parseList(waMessageSchema, raw),
    fallback: () => previewWhatsAppMessages(),
    schemaNote: "array of messages with id, conversationId, body",
  }),
);

export const getWhatsAppTemplates = cache(async (): Promise<Sourced<WaTemplate[]>> =>
  readModule<WaTemplate[]>({
    endpoint: ENDPOINTS.whatsappTemplates,
    capability: "whatsapp:view",
    contract: (raw) => parseList(waTemplateSchema, raw),
    fallback: previewWhatsAppTemplates,
    schemaNote: "array of templates with id, name, body, status",
  }),
);

/* ---------- Inquiries ---------- */
export const getInquiries = cache(async (): Promise<Sourced<Inquiry[]>> =>
  readModule<Inquiry[]>({
    endpoint: ENDPOINTS.inquiries,
    capability: "inquiries:view",
    contract: (raw) =>
      mapList(parseList(inquirySchema, raw), (items) => items.map((item) => ({ ...item, ref: item.ref || item.id }))),
    fallback: () => previewInquiries(),
    schemaNote: "array of inquiries with id, subject, source, status",
  }),
);

/* ---------- Projects ---------- */
export const getProjects = cache(async (): Promise<Sourced<Project[]>> =>
  readModule<Project[]>({
    endpoint: ENDPOINTS.projects,
    capability: "projects:view",
    contract: (raw) =>
      mapList(parseList(projectSchema, raw), (items) => items.map((item) => ({ ...item, code: item.code || item.id }))),
    fallback: previewProjects,
    schemaNote: "array of projects with id, name, status, milestones",
  }),
);

/* ---------- Tasks ---------- */
export const getTasks = cache(async (): Promise<Sourced<Task[]>> =>
  readModule<Task[]>({
    endpoint: ENDPOINTS.tasks,
    capability: "tasks:view",
    contract: (raw) =>
      mapList(parseList(taskSchema, raw), (items) => items.map((item) => ({ ...item, key: item.key || item.id }))),
    fallback: () => previewTasks(),
    schemaNote: "array of tasks with id, title, status, priority, dueDate",
  }),
);

/* ---------- Orchestration ---------- */
export const getWorkflowRuns = cache(async (): Promise<Sourced<WorkflowRun[]>> =>
  readModule<WorkflowRun[]>({
    endpoint: ENDPOINTS.orchestrationRuns,
    capability: "orchestration:view",
    contract: (raw) => parseList(workflowRunSchema, raw),
    fallback: () => previewWorkflowRuns(),
    schemaNote: "array of workflow runs with id, workflowName, status, steps",
  }),
);

/* ---------- AI Agents ---------- */
export const getAgents = cache(async (): Promise<Sourced<Agent[]>> =>
  readModule<Agent[]>({
    endpoint: ENDPOINTS.agents,
    capability: "agents:view",
    contract: (raw) => parseList(agentSchema, raw),
    fallback: () => previewAgents(),
    schemaNote: "array of agents with id, name, status, metrics",
  }),
);

/* ---------- Approvals ---------- */
export const getApprovals = cache(async (): Promise<Sourced<Approval[]>> =>
  readModule<Approval[]>({
    endpoint: ENDPOINTS.approvals,
    capability: "approvals:view",
    contract: (raw) =>
      mapList(parseList(approvalSchema, raw), (items) => items.map((item) => ({ ...item, ref: item.ref || item.id }))),
    fallback: () => previewApprovals(),
    schemaNote: "array of approvals with id, title, risk, status",
  }),
);

/* ---------- Audit logs ---------- */
export const getAuditLogs = cache(async (): Promise<Sourced<AuditLogEntry[]>> =>
  readModule<AuditLogEntry[]>({
    endpoint: ENDPOINTS.auditLogs,
    capability: "audit:view",
    contract: (raw) =>
      mapList(parseList(auditLogEntrySchema, raw), (items) =>
        items.map((item) => ({
          ...item,
          metadata: (redactValue(item.metadata) as Record<string, unknown>) ?? {},
        })),
      ),
    fallback: () =>
      previewAuditLogs().map((entry) => ({
        ...entry,
        metadata: redactValue(entry.metadata) as Record<string, unknown>,
      })),
    schemaNote: "array of audit entries with id, action, actorName, result",
  }),
);

/* ---------- Company activity ---------- */
export const getActivity = cache(async (): Promise<Sourced<ActivityEvent[]>> =>
  readModule<ActivityEvent[]>({
    endpoint: ENDPOINTS.activity,
    capability: "dashboard:view",
    contract: (raw) => parseList(activityEventSchema, raw),
    fallback: () => previewActivity(),
    schemaNote: "array of activity events with id, action, actorName, module",
  }),
);

/* ---------- Settings ---------- */
export const getSettings = cache(async (): Promise<Sourced<CompanySettings>> =>
  readModule<CompanySettings>({
    endpoint: ENDPOINTS.settings,
    capability: "settings:manage",
    contract: (raw) => parseObject(companySettingsSchema, raw),
    fallback: previewSettings,
    schemaNote: "settings object with company, notifications and security sections",
  }),
);
