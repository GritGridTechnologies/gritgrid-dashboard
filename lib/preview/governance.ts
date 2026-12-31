import type { ActivityEvent, AuditLogEntry, CompanySettings } from "@/lib/domain/types";
import { isoAt } from "@/lib/utils";

type AuditSeed = {
  actor: string;
  role: string;
  action: string;
  module: string;
  entity: string;
  result: AuditLogEntry["result"];
  day: number;
  hour: number;
  minute: number;
  ip?: string;
  metadata: Record<string, unknown>;
};

const AUDIT_SEEDS: AuditSeed[] = [
  { actor: "Priya Nair", role: "admin", action: "approval.approved", module: "Approvals", entity: "APR-1039", result: "success", day: 1, hour: 16, minute: 5, ip: "10.24.8.15", metadata: { ref: "APR-1039", reason: "Client confirmed revised timeline in writing.", sessionToken: "sample-not-a-real-token" } },
  { actor: "Tanvi Shah", role: "operations", action: "whatsapp.message.send_requested", module: "WhatsApp", entity: "wa_c_06", result: "blocked", day: 0, hour: 11, minute: 12, ip: "10.24.11.42", metadata: { conversationId: "wa_c_06", template: "document_request", reason: "Template paused; send blocked before dispatch.", apiKey: "sample-not-a-real-key" } },
  { actor: "Farhan Qureshi", role: "operations", action: "inquiry.status.changed", module: "Inquiries", entity: "INQ-2026-404", result: "success", day: 0, hour: 10, minute: 58, ip: "10.24.9.7", metadata: { from: "in_progress", to: "resolved" } },
  { actor: "System", role: "service", action: "workflow.run.failed", module: "Orchestration", entity: "wf_7f3a8e", result: "failed", day: 0, hour: 10, minute: 6, metadata: { queue: "messaging", attempts: 3, error: "Template not approved for sender (HTTP 400, code 132001)" } },
  { actor: "Zoya Khan", role: "operations", action: "inquiry.note.added", module: "Inquiries", entity: "INQ-2026-401", result: "success", day: 0, hour: 10, minute: 44, ip: "10.24.9.31", metadata: { noteLength: 96 } },
  { actor: "Aarav Mehta", role: "admin", action: "settings.security.update", module: "Settings", entity: "security", result: "success", day: 2, hour: 15, minute: 41, ip: "10.24.1.4", metadata: { changed: ["requireMfa"], authorization: "sample-not-a-real-credential" } },
  { actor: "Anonymous", role: "none", action: "auth.session.create", module: "Auth", entity: "session", result: "denied", day: 2, hour: 15, minute: 22, ip: "203.0.113.24", metadata: { reason: "Invalid credentials presented.", password: "sample-not-a-real-password" } },
  { actor: "Vikram Rao", role: "operations", action: "task.status.changed", module: "Tasks", entity: "GR-2403-113", result: "success", day: 1, hour: 17, minute: 48, ip: "10.24.6.18", metadata: { from: "todo", to: "in_progress" } },
  { actor: "Neha Kapoor", role: "admin", action: "employee.record.requested_update", module: "Employees", entity: "emp_024", result: "success", day: 1, hour: 9, minute: 50, ip: "10.24.4.11", metadata: { fields: ["status"], approvalRef: "APR-1041" } },
  { actor: "System", role: "service", action: "workflow.run.completed", module: "Orchestration", entity: "wf_7f3a90", result: "success", day: 0, hour: 11, minute: 22, metadata: { durationMs: 8420, steps: 5 } },
  { actor: "System", role: "service", action: "health.probe.ok", module: "System Health", entity: "/health", result: "success", day: 0, hour: 11, minute: 30, metadata: { api: "healthy", database: "healthy" } },
  { actor: "Ananya Iyer", role: "operations", action: "task.updated", module: "Tasks", entity: "GR-2401-129", result: "success", day: 1, hour: 13, minute: 12, ip: "10.24.7.22", metadata: { fields: ["tags"] } },
  { actor: "Kavya Reddy", role: "operations", action: "project.milestone.completed", module: "Projects", entity: "GR-2396", result: "success", day: 3, hour: 12, minute: 40, ip: "10.24.10.3", metadata: { milestone: "Handover and acceptance" } },
  { actor: "Ishita Banerjee", role: "operations", action: "approval.requested", module: "Approvals", entity: "APR-1039", result: "success", day: 1, hour: 14, minute: 10, ip: "10.24.6.27", metadata: { type: "Project change", risk: "medium" } },
  { actor: "Farhan Qureshi", role: "operations", action: "whatsapp.message.send_requested", module: "WhatsApp", entity: "wa_c_04", result: "success", day: 2, hour: 14, minute: 30, ip: "10.24.9.7", metadata: { conversationId: "wa_c_04", messageId: "wa_m_10", templateFree: true } },
  { actor: "Anonymous", role: "none", action: "auth.session.create", module: "Auth", entity: "session", result: "denied", day: 4, hour: 8, minute: 12, ip: "198.51.100.77", metadata: { reason: "Account temporarily locked after repeated failures." } },
  { actor: "Aditya Menon", role: "admin", action: "invoice.reissue.requested", module: "Finance", entity: "INV-2291", result: "success", day: 3, hour: 11, minute: 20, ip: "10.24.2.9", metadata: { reason: "Billing entity correction" } },
  { actor: "System", role: "service", action: "attendance.digest.generated", module: "Attendance", entity: "digest:today", result: "success", day: 0, hour: 9, minute: 31, metadata: { records: 348, anomalies: 4 } },
  { actor: "Sameer Kulkarni", role: "operations", action: "inquiry.assigned", module: "Inquiries", entity: "INQ-2026-407", result: "success", day: 1, hour: 18, minute: 25, ip: "10.24.5.16", metadata: { assignee: "Sameer Kulkarni" } },
  { actor: "Rohan Deshpande", role: "admin", action: "approval.requested", module: "Approvals", entity: "APR-1038", result: "success", day: 2, hour: 11, minute: 25, ip: "10.24.3.2", metadata: { type: "Security configuration", risk: "high" } },
  { actor: "System", role: "service", action: "backup.verification.completed", module: "System Health", entity: "backup:daily", result: "success", day: 1, hour: 15, minute: 46, metadata: { durationMs: 61240 } },
  { actor: "Zoya Khan", role: "operations", action: "whatsapp.conversation.assigned", module: "WhatsApp", entity: "wa_c_01", result: "success", day: 0, hour: 11, minute: 43, ip: "10.24.9.31", metadata: { assignee: "Zoya Khan" } },
  { actor: "Neha Kapoor", role: "admin", action: "employee.record.updated", module: "Employees", entity: "emp_015", result: "success", day: 5, hour: 10, minute: 5, ip: "10.24.4.11", metadata: { fields: ["status", "employmentType"] } },
  { actor: "Anonymous", role: "none", action: "audit_log.export.requested", module: "Audit Logs", entity: "audit:export", result: "blocked", day: 5, hour: 19, minute: 3, ip: "203.0.113.91", metadata: { reason: "Unauthenticated request." } },
  { actor: "Aarav Mehta", role: "admin", action: "settings.company.update", module: "Settings", entity: "company", result: "success", day: 6, hour: 12, minute: 20, ip: "10.24.1.4", metadata: { changed: ["supportEmail", "address"] } },
  { actor: "Yash Thakur", role: "operations", action: "task.created", module: "Tasks", entity: "GR-2406-114", result: "success", day: 0, hour: 9, minute: 12, ip: "10.24.8.33", metadata: { project: "Northline Attendance Pilot", priority: "high" } },
  { actor: "System", role: "service", action: "workflow.run.failed", module: "Orchestration", entity: "wf_7f3a87", result: "failed", day: 4, hour: 21, minute: 18, metadata: { queue: "delivery", attempts: 2, error: "Milestone lookup timed out after 15s." } },
  { actor: "Priya Nair", role: "admin", action: "role.capability.granted", module: "Settings", entity: "emp_017", result: "success", day: 3, hour: 13, minute: 2, ip: "10.24.1.6", metadata: { role: "operations" } },
];

export function previewAuditLogs(now: Date = new Date()): AuditLogEntry[] {
  return AUDIT_SEEDS.map((s, i) => ({
    id: `aud_${String(i + 1).padStart(4, "0")}`,
    timestamp: isoAt(s.day, s.hour, s.minute, now),
    actorName: s.actor,
    actorRole: s.role,
    action: s.action,
    module: s.module,
    entity: s.entity,
    result: s.result,
    ip: s.ip ?? null,
    metadata: s.metadata,
  })).sort((a, b) => b.timestamp.localeCompare(a.timestamp));
}

type ActivitySeed = {
  day: number;
  hour: number;
  minute: number;
  actorName: string;
  actorRole: string;
  module: string;
  action: string;
  entity: string;
  status: ActivityEvent["status"];
  detail: string;
};

const ACTIVITY_SEEDS: ActivitySeed[] = [
  { day: 0, hour: 11, minute: 42, actorName: "Ritika Sharma", actorRole: "Customer", module: "WhatsApp", action: "message.received", entity: "wa_c_01", status: "info", detail: "Inbound message on onboarding thread: 'Can we move the onboarding call to Thursday?'" },
  { day: 0, hour: 11, minute: 22, actorName: "Inquiry Triage Agent", actorRole: "AI Agent", module: "Orchestration", action: "workflow.completed", entity: "wf_7f3a90", status: "success", detail: "Routed 1 new inquiry to Zoya Khan in 8.4 s across 5 steps." },
  { day: 0, hour: 11, minute: 20, actorName: "Techie", actorRole: "Automation", module: "Orchestration", action: "workflow.started", entity: "wf_7f3a91", status: "info", detail: "WhatsApp delivery receipt sync started on queue messaging." },
  { day: 0, hour: 10, minute: 58, actorName: "Farhan Qureshi", actorRole: "Support", module: "Inquiries", action: "inquiry.status.changed", entity: "INQ-2026-404", status: "success", detail: "Status moved from In progress to Resolved." },
  { day: 0, hour: 10, minute: 48, actorName: "WhatsApp Reply Assistant", actorRole: "AI Agent", module: "AI Agents", action: "run.completed", entity: "agt_wa_reply", status: "success", detail: "Drafted 3 replies awaiting human approval." },
  { day: 0, hour: 10, minute: 42, actorName: "Tanvi Shah", actorRole: "Sales", module: "Approvals", action: "approval.requested", entity: "APR-1042", status: "warning", detail: "Requested approval for bulk WhatsApp reminder to 18 accounts (high risk)." },
  { day: 0, hour: 10, minute: 15, actorName: "Nimbus Logistics", actorRole: "Customer", module: "WhatsApp", action: "template.sent", entity: "wa_c_02", status: "success", detail: "Template 'delivery_update' dispatched." },
  { day: 0, hour: 10, minute: 6, actorName: "Techie", actorRole: "Automation", module: "Orchestration", action: "workflow.failed", entity: "wf_7f3a8e", status: "error", detail: "Invoice reminder dispatch failed after 3 attempts: template not approved." },
  { day: 0, hour: 9, minute: 55, actorName: "Neha Kapoor", actorRole: "People Ops", module: "Approvals", action: "approval.requested", entity: "APR-1041", status: "warning", detail: "Requested access termination for emp_024." },
  { day: 0, hour: 9, minute: 31, actorName: "Techie", actorRole: "Automation", module: "Attendance", action: "digest.generated", entity: "attendance:today", status: "success", detail: "Attendance digest generated for 348 records with 4 anomalies." },
  { day: 0, hour: 9, minute: 18, actorName: "Suresh Pillai", actorRole: "Customer", module: "Inquiries", action: "inquiry.created", entity: "INQ-2026-405", status: "info", detail: "New WhatsApp inquiry about annual maintenance plan for 3 sites." },
  { day: 0, hour: 9, minute: 12, actorName: "Yash Thakur", actorRole: "Delivery", module: "Tasks", action: "task.created", entity: "GR-2406-114", status: "info", detail: "Created task 'Biometric sync staging test'." },
  { day: 0, hour: 9, minute: 5, actorName: "Arjun Verma", actorRole: "Engineering", module: "System Health", action: "integration.checked", entity: "backend", status: "success", detail: "Backend health probe returned API healthy, database healthy." },
  { day: 1, hour: 18, minute: 25, actorName: "Sameer Kulkarni", actorRole: "Sales", module: "Inquiries", action: "inquiry.assigned", entity: "INQ-2026-407", status: "success", detail: "Assigned demo request to Sameer Kulkarni." },
  { day: 1, hour: 17, minute: 48, actorName: "Vikram Rao", actorRole: "Delivery", module: "Tasks", action: "task.status.changed", entity: "GR-2403-113", status: "info", detail: "Moved task from To do to In progress." },
  { day: 1, hour: 17, minute: 5, actorName: "Karthik Ranganathan", actorRole: "Customer", module: "WhatsApp", action: "message.received", entity: "wa_c_03", status: "info", detail: "Payment confirmation received." },
  { day: 1, hour: 16, minute: 5, actorName: "Priya Nair", actorRole: "Leadership", module: "Approvals", action: "approval.approved", entity: "APR-1039", status: "success", detail: "Approved Nimbus Fleet target date extension." },
  { day: 1, hour: 15, minute: 46, actorName: "Techie", actorRole: "Automation", module: "System Health", action: "backup.verified", entity: "backup:daily", status: "success", detail: "Nightly backup verification passed in 61.2 s." },
  { day: 1, hour: 14, minute: 10, actorName: "Ishita Banerjee", actorRole: "Delivery", module: "Approvals", action: "approval.requested", entity: "APR-1039", status: "warning", detail: "Requested two-week extension for Nimbus Fleet pilot." },
  { day: 1, hour: 11, minute: 40, actorName: "Ritika Sharma", actorRole: "Customer", module: "Inquiries", action: "inquiry.created", entity: "INQ-2026-401", status: "info", detail: "New WhatsApp inquiry about rollout timeline for 12 stores." },
  { day: 1, hour: 10, minute: 21, actorName: "Nimbus Logistics", actorRole: "Customer", module: "WhatsApp", action: "message.received", entity: "wa_c_02", status: "info", detail: "Acknowledged delivery update." },
  { day: 2, hour: 15, minute: 40, actorName: "Aarav Mehta", actorRole: "Leadership", module: "Approvals", action: "approval.rejected", entity: "APR-1038", status: "warning", detail: "Rejected admin IP allowlist until VPN path is documented." },
  { day: 2, hour: 14, minute: 30, actorName: "Farhan Qureshi", actorRole: "Support", module: "WhatsApp", action: "whatsapp.message.sent", entity: "wa_m_10", status: "success", detail: "Sent reply on resolved login thread." },
  { day: 2, hour: 13, minute: 50, actorName: "Anjali Deshmukh", actorRole: "Customer", module: "WhatsApp", action: "message.received", entity: "wa_c_04", status: "info", detail: "Reported dashboard login failure." },
  { day: 2, hour: 11, minute: 25, actorName: "Rohan Deshpande", actorRole: "Engineering", module: "Approvals", action: "approval.requested", entity: "APR-1038", status: "warning", detail: "Requested IP allowlist enforcement for admin role." },
  { day: 3, hour: 13, minute: 2, actorName: "Aarav Mehta", actorRole: "Leadership", module: "Settings", action: "role.granted", entity: "emp_017", status: "success", detail: "Granted Operations role to Ritu Agarwal." },
  { day: 3, hour: 16, minute: 12, actorName: "Techie", actorRole: "Automation", module: "WhatsApp", action: "message.failed", entity: "wa_m_12", status: "error", detail: "Template 'document_request' failed: template paused." },
  { day: 4, hour: 16, minute: 10, actorName: "Task Planner Agent", actorRole: "AI Agent", module: "AI Agents", action: "run.completed", entity: "agt_task_planner", status: "success", detail: "Suggested 6 tasks for the Arka ERP connector milestone." },
];

export function previewActivity(now: Date = new Date()): ActivityEvent[] {
  return ACTIVITY_SEEDS.map((s, i) => ({
    id: `act_${String(i + 1).padStart(4, "0")}`,
    timestamp: isoAt(s.day, s.hour, s.minute, now),
    actorName: s.actorName,
    actorRole: s.actorRole,
    module: s.module,
    action: s.action,
    entity: s.entity,
    status: s.status,
    detail: s.detail,
  })).sort((a, b) => b.timestamp.localeCompare(a.timestamp));
}

export function previewSettings(): CompanySettings {
  return {
    company: {
      legalName: "GritGrid Technologies Private Limited",
      displayName: "GritGrid Technologies",
      domain: "dashboard.gritgrid.in",
      timezone: "Asia/Kolkata",
      currency: "INR",
      supportEmail: "support@gritgrid.in",
      phone: "+91 80 4711 2200",
      address: "Level 4, Prestige Tech Park, Bengaluru, Karnataka 560103",
    },
    notifications: {
      approvalRequests: true,
      workflowFailures: true,
      inquiryAssignment: true,
      attendanceAnomalies: true,
      weeklyDigest: true,
      digestRecipients: "leadership@gritgrid.in, operations@gritgrid.in",
    },
    security: {
      sessionTimeoutMinutes: 30,
      requireMfa: true,
      ipAllowlistEnabled: false,
      auditRetentionDays: 365,
    },
  };
}
