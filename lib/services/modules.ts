import "server-only";
import { cache } from "react";
import { backendRequest, describeFailure } from "@/lib/backend/client";
import { ENDPOINTS } from "@/lib/backend/endpoints";
import type {
  ActivityEvent,
  Agent,
  Approval,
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
  AttendanceRecord,
} from "@/lib/domain/types";
import { liveResult, previewResult, type Sourced } from "@/lib/services/types";
import { isRecord, isRecordArray } from "@/lib/services/validate";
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
 * Module data services. Each attempts the documented backend endpoint first;
 * only a valid 2xx payload is surfaced as `live`. Anything else falls back to
 * an isolated preview dataset and carries the reason so the UI can label it.
 */

async function readModule<T>(opts: {
  endpoint: string;
  validate: (data: unknown) => T | null;
  fallback: () => T;
  schemaNote: string;
}): Promise<Sourced<T>> {
  const checkedAt = new Date().toISOString();
  const res = await backendRequest<unknown>(opts.endpoint);
  if (res.ok) {
    const parsed = opts.validate(res.data);
    if (parsed !== null) return liveResult(parsed, checkedAt);
    return previewResult(opts.fallback(), `Backend response did not match the expected schema (${opts.schemaNote}).`, checkedAt);
  }
  return previewResult(opts.fallback(), describeFailure(res.error), checkedAt);
}

const asArray = <T,>(guard: (r: Record<string, unknown>) => boolean, map: (r: Record<string, unknown>) => T) =>
  (data: unknown): T[] | null => {
    if (!isRecordArray(data)) return null;
    if (!data.every(guard)) return null;
    return data.map(map);
  };

/* ---------- Employees ---------- */
export const getEmployees = cache(async (): Promise<Sourced<Employee[]>> =>
  readModule<Employee[]>({
    endpoint: ENDPOINTS.employees,
    validate: asArray(
      (r) => typeof r.id === "string" && typeof r.name === "string" && typeof r.department === "string",
      (r) => ({
        id: String(r.id),
        name: String(r.name),
        email: String(r.email ?? ""),
        phone: String(r.phone ?? ""),
        role: String(r.role ?? ""),
        department: String(r.department ?? ""),
        status: (["active", "on_leave", "probation", "inactive"].includes(String(r.status)) ? r.status : "active") as Employee["status"],
        employmentType: (["full_time", "part_time", "contract", "intern"].includes(String(r.employmentType)) ? r.employmentType : "full_time") as Employee["employmentType"],
        location: String(r.location ?? ""),
        joinedAt: String(r.joinedAt ?? new Date().toISOString()),
        managerId: typeof r.managerId === "string" ? r.managerId : undefined,
        managerName: typeof r.managerName === "string" ? r.managerName : undefined,
      }),
    ),
    fallback: previewEmployees,
    schemaNote: "array of employee records with id, name, department",
  }),
);

/* ---------- Attendance (read-only) ---------- */
export const getAttendance = cache(async (): Promise<Sourced<AttendanceRecord[]>> =>
  readModule<AttendanceRecord[]>({
    endpoint: ENDPOINTS.attendance,
    validate: asArray(
      (r) => typeof r.id === "string" && typeof r.employeeId === "string" && typeof r.date === "string",
      (r) => ({
        id: String(r.id),
        employeeId: String(r.employeeId),
        employeeName: String(r.employeeName ?? ""),
        department: String(r.department ?? ""),
        date: String(r.date),
        status: (["present", "late", "absent", "leave", "remote"].includes(String(r.status)) ? r.status : "present") as AttendanceRecord["status"],
        checkIn: typeof r.checkIn === "string" ? r.checkIn : null,
        checkOut: typeof r.checkOut === "string" ? r.checkOut : null,
        workedMinutes: typeof r.workedMinutes === "number" ? r.workedMinutes : null,
        note: typeof r.note === "string" ? r.note : undefined,
      }),
    ),
    fallback: () => previewAttendance(),
    schemaNote: "array of attendance records with id, employeeId, date, status",
  }),
);

/* ---------- WhatsApp ---------- */
export const getWhatsAppConversations = cache(async (): Promise<Sourced<WaConversation[]>> =>
  readModule<WaConversation[]>({
    endpoint: ENDPOINTS.whatsappConversations,
    validate: asArray(
      (r) => typeof r.id === "string" && typeof r.contactName === "string",
      (r) => ({
        id: String(r.id),
        contactName: String(r.contactName),
        phone: String(r.phone ?? ""),
        status: (["open", "pending", "resolved"].includes(String(r.status)) ? r.status : "open") as WaConversation["status"],
        unread: typeof r.unread === "number" ? r.unread : 0,
        lastMessageAt: String(r.lastMessageAt ?? new Date().toISOString()),
        lastMessagePreview: String(r.lastMessagePreview ?? ""),
        assignedTo: typeof r.assignedTo === "string" ? r.assignedTo : null,
        tags: Array.isArray(r.tags) ? r.tags.map(String) : [],
      }),
    ),
    fallback: () => previewWhatsAppConversations(),
    schemaNote: "array of conversations with id, contactName, status",
  }),
);

export const getWhatsAppMessages = cache(async (): Promise<Sourced<WaMessage[]>> =>
  readModule<WaMessage[]>({
    endpoint: ENDPOINTS.whatsappMessages,
    validate: asArray(
      (r) => typeof r.id === "string" && typeof r.conversationId === "string" && typeof r.body === "string",
      (r) => ({
        id: String(r.id),
        conversationId: String(r.conversationId),
        direction: r.direction === "outbound" ? "outbound" : "inbound",
        body: String(r.body),
        status: (["queued", "sent", "delivered", "read", "failed"].includes(String(r.status)) ? r.status : "sent") as WaMessage["status"],
        timestamp: String(r.timestamp ?? new Date().toISOString()),
        templateName: typeof r.templateName === "string" ? r.templateName : undefined,
      }),
    ),
    fallback: () => previewWhatsAppMessages(),
    schemaNote: "array of messages with id, conversationId, body",
  }),
);

export const getWhatsAppTemplates = cache(async (): Promise<Sourced<WaTemplate[]>> =>
  readModule<WaTemplate[]>({
    endpoint: ENDPOINTS.whatsappTemplates,
    validate: asArray(
      (r) => typeof r.id === "string" && typeof r.name === "string" && typeof r.body === "string",
      (r) => ({
        id: String(r.id),
        name: String(r.name),
        category: (["utility", "marketing", "authentication"].includes(String(r.category)) ? r.category : "utility") as WaTemplate["category"],
        language: String(r.language ?? "en"),
        status: (["approved", "pending", "rejected", "paused"].includes(String(r.status)) ? r.status : "pending") as WaTemplate["status"],
        body: String(r.body),
        variables: Array.isArray(r.variables) ? r.variables.map(String) : [],
      }),
    ),
    fallback: previewWhatsAppTemplates,
    schemaNote: "array of templates with id, name, body, status",
  }),
);

/* ---------- Inquiries ---------- */
export const getInquiries = cache(async (): Promise<Sourced<Inquiry[]>> =>
  readModule<Inquiry[]>({
    endpoint: ENDPOINTS.inquiries,
    validate: asArray(
      (r) => typeof r.id === "string" && typeof r.subject === "string",
      (r) => ({
        id: String(r.id),
        ref: String(r.ref ?? r.id),
        contactName: String(r.contactName ?? ""),
        company: typeof r.company === "string" ? r.company : null,
        email: String(r.email ?? ""),
        phone: String(r.phone ?? ""),
        source: (["website", "whatsapp", "email", "referral", "phone"].includes(String(r.source)) ? r.source : "website") as Inquiry["source"],
        subject: String(r.subject),
        message: String(r.message ?? ""),
        status: (["new", "in_progress", "waiting", "resolved", "closed"].includes(String(r.status)) ? r.status : "new") as Inquiry["status"],
        priority: (["low", "medium", "high"].includes(String(r.priority)) ? r.priority : "medium") as Inquiry["priority"],
        assigneeId: typeof r.assigneeId === "string" ? r.assigneeId : null,
        assigneeName: typeof r.assigneeName === "string" ? r.assigneeName : null,
        createdAt: String(r.createdAt ?? new Date().toISOString()),
        updatedAt: String(r.updatedAt ?? r.createdAt ?? new Date().toISOString()),
        notes: Array.isArray(r.notes)
          ? r.notes.filter(isRecord).map((n, i) => ({
              id: String(n.id ?? `note_${i}`),
              author: String(n.author ?? "Unknown"),
              createdAt: String(n.createdAt ?? new Date().toISOString()),
              body: String(n.body ?? ""),
            }))
          : [],
      }),
    ),
    fallback: () => previewInquiries(),
    schemaNote: "array of inquiries with id, subject, source, status",
  }),
);

/* ---------- Projects ---------- */
export const getProjects = cache(async (): Promise<Sourced<Project[]>> =>
  readModule<Project[]>({
    endpoint: ENDPOINTS.projects,
    validate: asArray(
      (r) => typeof r.id === "string" && typeof r.name === "string",
      (r) => ({
        id: String(r.id),
        code: String(r.code ?? r.id),
        name: String(r.name),
        client: String(r.client ?? ""),
        status: (["planning", "active", "on_hold", "at_risk", "completed"].includes(String(r.status)) ? r.status : "planning") as Project["status"],
        ownerId: String(r.ownerId ?? ""),
        ownerName: String(r.ownerName ?? ""),
        progress: typeof r.progress === "number" ? Math.max(0, Math.min(100, r.progress)) : 0,
        startDate: String(r.startDate ?? new Date().toISOString()),
        targetDate: String(r.targetDate ?? new Date().toISOString()),
        description: String(r.description ?? ""),
        milestones: Array.isArray(r.milestones)
          ? r.milestones.filter(isRecord).map((m, i) => ({
              id: String(m.id ?? `ms_${i}`),
              name: String(m.name ?? ""),
              dueDate: String(m.dueDate ?? new Date().toISOString()),
              status: (["done", "in_progress", "pending", "overdue"].includes(String(m.status)) ? m.status : "pending") as Project["milestones"][number]["status"],
            }))
          : [],
      }),
    ),
    fallback: previewProjects,
    schemaNote: "array of projects with id, name, status, milestones",
  }),
);

/* ---------- Tasks ---------- */
export const getTasks = cache(async (): Promise<Sourced<Task[]>> =>
  readModule<Task[]>({
    endpoint: ENDPOINTS.tasks,
    validate: asArray(
      (r) => typeof r.id === "string" && typeof r.title === "string",
      (r) => ({
        id: String(r.id),
        key: String(r.key ?? r.id),
        title: String(r.title),
        description: String(r.description ?? ""),
        projectId: String(r.projectId ?? ""),
        projectName: String(r.projectName ?? ""),
        status: (["backlog", "todo", "in_progress", "review", "done"].includes(String(r.status)) ? r.status : "todo") as Task["status"],
        priority: (["low", "medium", "high", "urgent"].includes(String(r.priority)) ? r.priority : "medium") as Task["priority"],
        assigneeId: typeof r.assigneeId === "string" ? r.assigneeId : null,
        assigneeName: typeof r.assigneeName === "string" ? r.assigneeName : null,
        dueDate: String(r.dueDate ?? new Date().toISOString()),
        createdAt: String(r.createdAt ?? new Date().toISOString()),
        updatedAt: String(r.updatedAt ?? new Date().toISOString()),
        tags: Array.isArray(r.tags) ? r.tags.map(String) : [],
      }),
    ),
    fallback: () => previewTasks(),
    schemaNote: "array of tasks with id, title, status, priority, dueDate",
  }),
);

/* ---------- Orchestration ---------- */
export const getWorkflowRuns = cache(async (): Promise<Sourced<WorkflowRun[]>> =>
  readModule<WorkflowRun[]>({
    endpoint: ENDPOINTS.orchestrationRuns,
    validate: asArray(
      (r) => typeof r.id === "string" && typeof r.workflowName === "string",
      (r) => ({
        id: String(r.id),
        workflowName: String(r.workflowName),
        trigger: String(r.trigger ?? ""),
        queue: String(r.queue ?? "default"),
        status: (["success", "failed", "running", "queued", "retrying", "cancelled"].includes(String(r.status)) ? r.status : "queued") as WorkflowRun["status"],
        startedAt: String(r.startedAt ?? new Date().toISOString()),
        finishedAt: typeof r.finishedAt === "string" ? r.finishedAt : null,
        durationMs: typeof r.durationMs === "number" ? r.durationMs : null,
        attempts: typeof r.attempts === "number" ? r.attempts : 1,
        error: typeof r.error === "string" ? r.error : null,
        steps: Array.isArray(r.steps)
          ? r.steps.filter(isRecord).map((s, i) => ({
              id: String(s.id ?? `step_${i}`),
              name: String(s.name ?? "Step"),
              status: (["success", "failed", "running", "pending", "skipped", "retrying"].includes(String(s.status)) ? s.status : "pending") as WorkflowRun["steps"][number]["status"],
              attempt: typeof s.attempt === "number" ? s.attempt : 1,
              durationMs: typeof s.durationMs === "number" ? s.durationMs : null,
              startedAt: typeof s.startedAt === "string" ? s.startedAt : null,
              error: typeof s.error === "string" ? s.error : null,
            }))
          : [],
      }),
    ),
    fallback: () => previewWorkflowRuns(),
    schemaNote: "array of workflow runs with id, workflowName, status, steps",
  }),
);

/* ---------- AI Agents ---------- */
export const getAgents = cache(async (): Promise<Sourced<Agent[]>> =>
  readModule<Agent[]>({
    endpoint: ENDPOINTS.agents,
    validate: asArray(
      (r) => typeof r.id === "string" && typeof r.name === "string",
      (r) => {
        const metrics = isRecord(r.metrics) ? r.metrics : {};
        return {
          id: String(r.id),
          name: String(r.name),
          purpose: String(r.purpose ?? ""),
          status: (["active", "idle", "paused", "error"].includes(String(r.status)) ? r.status : "idle") as Agent["status"],
          model: String(r.model ?? ""),
          capabilities: Array.isArray(r.capabilities) ? r.capabilities.map(String) : [],
          owner: String(r.owner ?? ""),
          lastRunAt: typeof r.lastRunAt === "string" ? r.lastRunAt : null,
          runs: Array.isArray(r.runs)
            ? r.runs.filter(isRecord).map((run, i) => ({
                id: String(run.id ?? `run_${i}`),
                startedAt: String(run.startedAt ?? new Date().toISOString()),
                status: (["success", "failed", "running"].includes(String(run.status)) ? run.status : "success") as Agent["runs"][number]["status"],
                durationMs: typeof run.durationMs === "number" ? run.durationMs : 0,
              }))
            : [],
          metrics: {
            runs7d: typeof metrics.runs7d === "number" ? metrics.runs7d : 0,
            successRate: typeof metrics.successRate === "number" ? metrics.successRate : 0,
            avgLatencyMs: typeof metrics.avgLatencyMs === "number" ? metrics.avgLatencyMs : 0,
            volume7d: typeof metrics.volume7d === "number" ? metrics.volume7d : 0,
            costInr7d: typeof metrics.costInr7d === "number" ? metrics.costInr7d : null,
          },
        };
      },
    ),
    fallback: () => previewAgents(),
    schemaNote: "array of agents with id, name, status, metrics",
  }),
);

/* ---------- Approvals ---------- */
export const getApprovals = cache(async (): Promise<Sourced<Approval[]>> =>
  readModule<Approval[]>({
    endpoint: ENDPOINTS.approvals,
    validate: asArray(
      (r) => typeof r.id === "string" && typeof r.title === "string",
      (r) => ({
        id: String(r.id),
        ref: String(r.ref ?? r.id),
        title: String(r.title),
        type: String(r.type ?? ""),
        module: String(r.module ?? ""),
        requesterName: String(r.requesterName ?? ""),
        requesterRole: String(r.requesterRole ?? ""),
        risk: (["low", "medium", "high"].includes(String(r.risk)) ? r.risk : "medium") as Approval["risk"],
        details: String(r.details ?? ""),
        submittedAt: String(r.submittedAt ?? new Date().toISOString()),
        status: (["pending", "approved", "rejected"].includes(String(r.status)) ? r.status : "pending") as Approval["status"],
        decidedAt: typeof r.decidedAt === "string" ? r.decidedAt : null,
        decidedBy: typeof r.decidedBy === "string" ? r.decidedBy : null,
        decisionReason: typeof r.decisionReason === "string" ? r.decisionReason : null,
      }),
    ),
    fallback: () => previewApprovals(),
    schemaNote: "array of approvals with id, title, risk, status",
  }),
);

/* ---------- Audit logs ---------- */
export const getAuditLogs = cache(async (): Promise<Sourced<AuditLogEntry[]>> =>
  readModule<AuditLogEntry[]>({
    endpoint: ENDPOINTS.auditLogs,
    validate: asArray(
      (r) => typeof r.id === "string" && typeof r.action === "string",
      (r) => ({
        id: String(r.id),
        timestamp: String(r.timestamp ?? new Date().toISOString()),
        actorName: String(r.actorName ?? "Unknown"),
        actorRole: String(r.actorRole ?? ""),
        action: String(r.action),
        module: String(r.module ?? ""),
        entity: String(r.entity ?? ""),
        result: (["success", "denied", "failed", "blocked"].includes(String(r.result)) ? r.result : "success") as AuditLogEntry["result"],
        ip: typeof r.ip === "string" ? r.ip : null,
        metadata: (redactValue(isRecord(r.metadata) ? r.metadata : {}) as Record<string, unknown>) ?? {},
      }),
    ),
    fallback: () => previewAuditLogs().map((e) => ({ ...e, metadata: redactValue(e.metadata) as Record<string, unknown> })),
    schemaNote: "array of audit entries with id, action, actorName, result",
  }),
);

/* ---------- Company activity ---------- */
export const getActivity = cache(async (): Promise<Sourced<ActivityEvent[]>> =>
  readModule<ActivityEvent[]>({
    endpoint: ENDPOINTS.activity,
    validate: asArray(
      (r) => typeof r.id === "string" && typeof r.action === "string",
      (r) => ({
        id: String(r.id),
        timestamp: String(r.timestamp ?? new Date().toISOString()),
        actorName: String(r.actorName ?? "Unknown"),
        actorRole: String(r.actorRole ?? ""),
        module: String(r.module ?? ""),
        action: String(r.action),
        entity: String(r.entity ?? ""),
        status: (["success", "warning", "error", "info"].includes(String(r.status)) ? r.status : "info") as ActivityEvent["status"],
        detail: String(r.detail ?? ""),
      }),
    ),
    fallback: () => previewActivity(),
    schemaNote: "array of activity events with id, action, actorName, module",
  }),
);

/* ---------- Settings ---------- */
export const getSettings = cache(async (): Promise<Sourced<CompanySettings>> => {
  const checkedAt = new Date().toISOString();
  const fallback = previewSettings();
  const res = await backendRequest<unknown>(ENDPOINTS.settings);
  const parsed = res.ok && isRecord(res.data) && isRecord(res.data.company) && isRecord(res.data.notifications) && isRecord(res.data.security)
    ? (res.data as unknown as CompanySettings)
    : null;
  if (parsed) return liveResult(parsed, checkedAt);
  return previewResult(
    fallback,
    res.ok ? "Backend settings response did not match the expected schema." : describeFailure(res.error),
    checkedAt,
  );
});
