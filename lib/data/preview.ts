import type {
  ActivityEvent,
  Agent,
  Approval,
  AttendanceRecord,
  AuditEntry,
  Employee,
  Inquiry,
  Integration,
  Project,
  QueueSummary,
  Task,
  WaTemplate,
  WaThread,
  Workflow,
  WorkflowRun,
  WorkspaceSettings,
} from "./types";

/**
 * Preview datasets for modules that have no connected API yet.
 * Every screen rendering these records must visibly label them as preview data.
 */
export const PREVIEW_NOTE = "Preview data — sample records for layout only. Nothing here is live company data.";

export const PREVIEW_TODAY = "2026-12-31";

/* ------------------------------------------------------------------ */
/* Employees                                                           */
/* ------------------------------------------------------------------ */

export const PREVIEW_EMPLOYEES: Employee[] = [
  { id: "emp-01", code: "GG-001", name: "Aarav Mehta", roleTitle: "Head of Operations", department: "Operations", status: "active", joinedAt: "2023-04-10", managerId: null, workMode: "hybrid", location: "Bengaluru" },
  { id: "emp-02", code: "GG-002", name: "Diya Sharma", roleTitle: "Operations Manager", department: "Operations", status: "active", joinedAt: "2024-01-15", managerId: "emp-01", workMode: "onsite", location: "Bengaluru" },
  { id: "emp-03", code: "GG-003", name: "Kabir Nair", roleTitle: "Engineering Lead", department: "Engineering", status: "active", joinedAt: "2022-11-02", managerId: null, workMode: "hybrid", location: "Bengaluru" },
  { id: "emp-04", code: "GG-004", name: "Ishita Rao", roleTitle: "Senior Software Engineer", department: "Engineering", status: "active", joinedAt: "2023-08-21", managerId: "emp-03", workMode: "remote", location: "Pune" },
  { id: "emp-05", code: "GG-005", name: "Rohan Iyer", roleTitle: "Software Engineer", department: "Engineering", status: "active", joinedAt: "2024-06-03", managerId: "emp-03", workMode: "hybrid", location: "Bengaluru" },
  { id: "emp-06", code: "GG-006", name: "Meera Krishnan", roleTitle: "QA Engineer", department: "Engineering", status: "on_leave", joinedAt: "2024-09-16", managerId: "emp-03", workMode: "onsite", location: "Bengaluru" },
  { id: "emp-07", code: "GG-007", name: "Vivaan Patel", roleTitle: "Automation Specialist", department: "Orchestration", status: "active", joinedAt: "2025-02-10", managerId: "emp-01", workMode: "hybrid", location: "Ahmedabad" },
  { id: "emp-08", code: "GG-008", name: "Ananya Gupta", roleTitle: "AI Operations Analyst", department: "AI Operations", status: "active", joinedAt: "2025-05-19", managerId: "emp-01", workMode: "remote", location: "New Delhi" },
  { id: "emp-09", code: "GG-009", name: "Arjun Verma", roleTitle: "Customer Support Lead", department: "Customer Ops", status: "active", joinedAt: "2023-12-01", managerId: "emp-02", workMode: "onsite", location: "Bengaluru" },
  { id: "emp-10", code: "GG-010", name: "Sara Fernandes", roleTitle: "Support Associate", department: "Customer Ops", status: "probation", joinedAt: "2026-11-02", managerId: "emp-09", workMode: "hybrid", location: "Panaji" },
  { id: "emp-11", code: "GG-011", name: "Neel Joshi", roleTitle: "Finance & Compliance", department: "Finance", status: "active", joinedAt: "2024-03-25", managerId: "emp-01", workMode: "onsite", location: "Bengaluru" },
  { id: "emp-12", code: "GG-012", name: "Tara Menon", roleTitle: "People Operations", department: "People", status: "active", joinedAt: "2024-08-12", managerId: "emp-01", workMode: "hybrid", location: "Kochi" },
  { id: "emp-13", code: "GG-013", name: "Aditya Kulkarni", roleTitle: "Platform Engineer", department: "Engineering", status: "inactive", joinedAt: "2023-02-06", managerId: "emp-03", workMode: "remote", location: "Nagpur" },
  { id: "emp-14", code: "GG-014", name: "Zoya Khan", roleTitle: "Data Analyst", department: "AI Operations", status: "active", joinedAt: "2025-10-06", managerId: "emp-08", workMode: "remote", location: "Lucknow" },
];

export const EMPLOYEE_DEPARTMENTS = Array.from(new Set(PREVIEW_EMPLOYEES.map((e) => e.department))).sort();

/* ------------------------------------------------------------------ */
/* Attendance                                                          */
/* ------------------------------------------------------------------ */

export const ATTENDANCE_DATES = [
  "2026-12-25",
  "2026-12-26",
  "2026-12-27",
  "2026-12-28",
  "2026-12-29",
  "2026-12-30",
  "2026-12-31",
];

const WEEKEND_DATES = new Set(["2026-12-26", "2026-12-27"]);

function hashRoll(employeeIndex: number, dateIndex: number): number {
  let h = (employeeIndex + 1) * 2654435761;
  h = (h ^ ((dateIndex + 7) * 40503)) >>> 0;
  h = (h ^ (h >>> 15)) >>> 0;
  return h % 100;
}

function buildAttendance(): AttendanceRecord[] {
  const records: AttendanceRecord[] = [];
  PREVIEW_EMPLOYEES.forEach((employee, employeeIndex) => {
    if (employee.status === "inactive") return;
    ATTENDANCE_DATES.forEach((date, dateIndex) => {
      const id = `att-${employee.id}-${date}`;
      if (WEEKEND_DATES.has(date)) {
        records.push({ id, employeeId: employee.id, date, status: "leave", checkIn: null, checkOut: null, note: "Weekly off" });
        return;
      }
      if (employee.status === "on_leave") {
        records.push({ id, employeeId: employee.id, date, status: "leave", checkIn: null, checkOut: null, note: "Approved leave" });
        return;
      }
      if (employee.id === "emp-05" && date === "2026-12-30") {
        records.push({ id, employeeId: employee.id, date, status: "absent", checkIn: null, checkOut: null, note: "Unplanned absence — no leave request" });
        return;
      }
      if (employee.id === "emp-10" && date === "2026-12-29") {
        records.push({ id, employeeId: employee.id, date, status: "late", checkIn: "10:04", checkOut: "18:40", note: "Late arrival flagged (> 15 min grace)" });
        return;
      }
      const roll = hashRoll(employeeIndex, dateIndex);
      if (roll < 13) {
        records.push({ id, employeeId: employee.id, date, status: "leave", checkIn: null, checkOut: null, note: "Approved leave" });
      } else if (roll < 22) {
        records.push({ id, employeeId: employee.id, date, status: "absent", checkIn: null, checkOut: null, note: "No check-in recorded" });
      } else if (roll < 38) {
        const minute = String(16 + ((employeeIndex * 7 + dateIndex * 3) % 28)).padStart(2, "0");
        records.push({ id, employeeId: employee.id, date, status: "late", checkIn: `09:${minute}`, checkOut: "18:35", note: "Late arrival flagged (> 15 min grace)" });
      } else {
        const inMinute = String(1 + ((employeeIndex * 5 + dateIndex * 11) % 13)).padStart(2, "0");
        const outMinute = String(5 + ((employeeIndex * 3 + dateIndex * 7) % 25)).padStart(2, "0");
        records.push({ id, employeeId: employee.id, date, status: "present", checkIn: `09:${inMinute}`, checkOut: `18:${outMinute}`, note: null });
      }
    });
  });
  return records;
}

export const PREVIEW_ATTENDANCE: AttendanceRecord[] = buildAttendance();

/* ------------------------------------------------------------------ */
/* Company Activity                                                    */
/* ------------------------------------------------------------------ */

export const PREVIEW_ACTIVITY: ActivityEvent[] = [
  { id: "act-01", at: "2026-12-31T10:12:00+05:30", module: "whatsapp", actorName: "Arjun Verma", actorRole: "Customer Support Lead", action: "Template submitted for review", targetType: "WhatsApp template", targetId: "tpl-03", targetLabel: "followup_reminder_v2", result: "pending", auditRef: "AUD-2026-1212", summary: "Template followup_reminder_v2 submitted for provider review." },
  { id: "act-02", at: "2026-12-31T09:58:00+05:30", module: "orchestration", actorName: "Techie Scheduler", actorRole: "System", action: "Workflow run failed", targetType: "Workflow run", targetId: "run-05", targetLabel: "Daily attendance digest · run-05", result: "failed", auditRef: "AUD-2026-1211", summary: "Step 'Fetch attendance sheet' exited with a timeout after 2 attempts." },
  { id: "act-03", at: "2026-12-31T09:41:00+05:30", module: "attendance", actorName: "Diya Sharma", actorRole: "Operations Manager", action: "Attendance exception flagged", targetType: "Employee", targetId: "emp-05", targetLabel: "Rohan Iyer", result: "success", auditRef: "AUD-2026-1210", summary: "Unplanned absence recorded for 30 Dec 2026." },
  { id: "act-04", at: "2026-12-31T09:30:00+05:30", module: "approvals", actorName: "Vivaan Patel", actorRole: "Automation Specialist", action: "Approval requested", targetType: "Approval", targetId: "apr-02", targetLabel: "Resume paused orchestration workflow", result: "pending", auditRef: "AUD-2026-1209", summary: "Requested approval to resume workflow wf-02 after queue drain." },
  { id: "act-05", at: "2026-12-31T09:12:00+05:30", module: "inquiries", actorName: "Arjun Verma", actorRole: "Customer Support Lead", action: "Inquiry assigned", targetType: "Inquiry", targetId: "inq-01", targetLabel: "INQ-1042", result: "success", auditRef: "AUD-2026-1208", summary: "Assigned to Sara Fernandes and moved to Contacted." },
  { id: "act-06", at: "2026-12-31T08:45:00+05:30", module: "integrations", actorName: "System Monitor", actorRole: "System", action: "Integration health degraded", targetType: "Integration", targetId: "int-01", targetLabel: "WhatsApp Business API", result: "failed", auditRef: "AUD-2026-1207", summary: "Last sync exceeded its expected window." },
  { id: "act-07", at: "2026-12-30T18:22:00+05:30", module: "tasks", actorName: "Ishita Rao", actorRole: "Senior Software Engineer", action: "Task status changed", targetType: "Task", targetId: "tsk-04", targetLabel: "TSK-104", result: "success", auditRef: "AUD-2026-1206", summary: "Moved from In review to Done." },
  { id: "act-08", at: "2026-12-30T17:50:00+05:30", module: "projects", actorName: "Diya Sharma", actorRole: "Operations Manager", action: "Milestone marked blocked", targetType: "Project", targetId: "prj-02", targetLabel: "WhatsApp Inbox Consolidation", result: "success", auditRef: "AUD-2026-1205", summary: "Milestone 'Template approval' marked blocked pending provider review." },
  { id: "act-09", at: "2026-12-30T16:05:00+05:30", module: "employees", actorName: "Tara Menon", actorRole: "People Operations", action: "Employee status changed", targetType: "Employee", targetId: "emp-06", targetLabel: "Meera Krishnan", result: "success", auditRef: "AUD-2026-1204", summary: "Status updated to On leave." },
  { id: "act-10", at: "2026-12-30T15:18:00+05:30", module: "agents", actorName: "Ananya Gupta", actorRole: "AI Operations Analyst", action: "Agent configuration changed", targetType: "Agent", targetId: "agt-04", targetLabel: "Techie · Workflow Supervisor", result: "success", auditRef: "AUD-2026-1203", summary: "Tool scope 'workflow.retry' narrowed to approval-required." },
  { id: "act-11", at: "2026-12-30T14:02:00+05:30", module: "orchestration", actorName: "Vivaan Patel", actorRole: "Automation Specialist", action: "Run retried", targetType: "Workflow run", targetId: "run-07", targetLabel: "Inquiry intake router · run-07", result: "success", auditRef: "AUD-2026-1202", summary: "Retry attempt 2 started from the failed step." },
  { id: "act-12", at: "2026-12-30T12:40:00+05:30", module: "whatsapp", actorName: "Arjun Verma", actorRole: "Customer Support Lead", action: "Outbound message attempt denied", targetType: "Thread", targetId: "th-03", targetLabel: "Thread th-03", result: "denied", auditRef: "AUD-2026-1201", summary: "Send blocked because no authenticated session or messaging API was available." },
  { id: "act-13", at: "2026-12-30T11:26:00+05:30", module: "approvals", actorName: "Diya Sharma", actorRole: "Operations Manager", action: "Approval approved", targetType: "Approval", targetId: "apr-05", targetLabel: "Bulk attendance correction", result: "success", auditRef: "AUD-2026-1200", summary: "Approved with reason: 'Verified against site register'." },
  { id: "act-14", at: "2026-12-30T10:15:00+05:30", module: "audit-logs", actorName: "Neel Joshi", actorRole: "Finance & Compliance", action: "Audit export requested", targetType: "Workspace", targetId: "ws-01", targetLabel: "Workspace audit trail", result: "denied", auditRef: "AUD-2026-1199", summary: "Export unavailable: no export API connected." },
  { id: "act-15", at: "2026-12-29T17:44:00+05:30", module: "tasks", actorName: "Diya Sharma", actorRole: "Operations Manager", action: "Task created", targetType: "Task", targetId: "tsk-11", targetLabel: "TSK-111", result: "success", auditRef: "AUD-2026-1198", summary: "Created under project Inquiry Pipeline Cleanup." },
  { id: "act-16", at: "2026-12-29T15:30:00+05:30", module: "settings", actorName: "Aarav Mehta", actorRole: "Head of Operations", action: "Workspace setting updated", targetType: "Workspace", targetId: "ws-01", targetLabel: "Workspace", result: "success", auditRef: "AUD-2026-1197", summary: "Week start changed to Monday." },
  { id: "act-17", at: "2026-12-29T11:05:00+05:30", module: "system-health", actorName: "System Monitor", actorRole: "System", action: "Backend health check passed", targetType: "Service", targetId: "svc-backend-api", targetLabel: "GritGrid backend API", result: "success", auditRef: "AUD-2026-1196", summary: "API and database both reported healthy." },
  { id: "act-18", at: "2026-12-28T16:20:00+05:30", module: "inquiries", actorName: "Sara Fernandes", actorRole: "Support Associate", action: "Note added", targetType: "Inquiry", targetId: "inq-04", targetLabel: "INQ-1045", result: "success", auditRef: "AUD-2026-1195", summary: "Added follow-up note after discovery call." },
];

/* ------------------------------------------------------------------ */
/* Inquiries                                                           */
/* ------------------------------------------------------------------ */

export const PREVIEW_INQUIRIES: Inquiry[] = [
  { id: "inq-01", code: "INQ-1042", subject: "Attendance reporting for three sites", contactLabel: "Preview contact A", source: "website", status: "new", priority: "high", ownerId: null, createdAt: "2026-12-31T08:20:00+05:30", updatedAt: "2026-12-31T08:20:00+05:30", nextFollowUpAt: "2026-12-31T15:00:00+05:30", summary: "Inbound form describing multi-site attendance reporting needs.", notes: [], tags: ["multi-site", "attendance"] },
  { id: "inq-02", code: "INQ-1041", subject: "WhatsApp notifications for shift reminders", contactLabel: "Preview contact B", source: "whatsapp", status: "contacted", priority: "medium", ownerId: "emp-09", createdAt: "2026-12-30T11:10:00+05:30", updatedAt: "2026-12-31T09:12:00+05:30", nextFollowUpAt: "2027-01-02T11:00:00+05:30", summary: "Asked about templated shift reminders and delivery reporting.", notes: [{ id: "note-01", at: "2026-12-31T09:10:00+05:30", authorName: "Arjun Verma", body: "Shared template requirements and requested a follow-up call next week." }], tags: ["whatsapp", "shifts"] },
  { id: "inq-03", code: "INQ-1040", subject: "Employee directory integration question", contactLabel: "Preview contact C", source: "email", status: "qualified", priority: "medium", ownerId: "emp-02", createdAt: "2026-12-29T14:45:00+05:30", updatedAt: "2026-12-30T16:30:00+05:30", nextFollowUpAt: "2027-01-05T10:30:00+05:30", summary: "Wants to know how employee records sync with attendance.", notes: [{ id: "note-02", at: "2026-12-30T16:30:00+05:30", authorName: "Diya Sharma", body: "Qualified over call. Waiting on their current directory export format." }], tags: ["employees", "integration"] },
  { id: "inq-04", code: "INQ-1039", subject: "Task board for field supervisors", contactLabel: "Preview contact D", source: "referral", status: "proposal", priority: "high", ownerId: "emp-02", createdAt: "2026-12-27T10:05:00+05:30", updatedAt: "2026-12-30T12:00:00+05:30", nextFollowUpAt: "2027-01-03T12:00:00+05:30", summary: "Referred inquiry about task assignment for field teams.", notes: [{ id: "note-03", at: "2026-12-30T12:00:00+05:30", authorName: "Sara Fernandes", body: "Proposal outline shared. Awaiting feedback on board views." }], tags: ["tasks", "field-ops"] },
  { id: "inq-05", code: "INQ-1038", subject: "Audit trail for approvals", contactLabel: "Preview contact E", source: "phone", status: "qualified", priority: "urgent", ownerId: "emp-01", createdAt: "2026-12-26T09:30:00+05:30", updatedAt: "2026-12-29T17:15:00+05:30", nextFollowUpAt: "2026-12-31T17:00:00+05:30", summary: "Compliance-driven inquiry about approval audit history.", notes: [{ id: "note-04", at: "2026-12-29T17:15:00+05:30", authorName: "Aarav Mehta", body: "Requested a walkthrough of approval logging before next review." }], tags: ["audit", "compliance"] },
  { id: "inq-06", code: "INQ-1037", subject: "Orchestration retry semantics", contactLabel: "Preview contact F", source: "website", status: "contacted", priority: "low", ownerId: "emp-07", createdAt: "2026-12-24T15:00:00+05:30", updatedAt: "2026-12-28T10:20:00+05:30", nextFollowUpAt: null, summary: "Technical question about retry behavior for failed workflow steps.", notes: [], tags: ["orchestration"] },
  { id: "inq-07", code: "INQ-1036", subject: "Multi-branch attendance consolidation", contactLabel: "Preview contact G", source: "walk_in", status: "proposal", priority: "medium", ownerId: "emp-09", createdAt: "2026-12-22T11:40:00+05:30", updatedAt: "2026-12-29T15:10:00+05:30", nextFollowUpAt: "2027-01-04T11:00:00+05:30", summary: "Walk-in inquiry regarding consolidated attendance across branches.", notes: [], tags: ["attendance"] },
  { id: "inq-08", code: "INQ-1035", subject: "Agent permissions review", contactLabel: "Preview contact H", source: "email", status: "won", priority: "medium", ownerId: "emp-08", createdAt: "2026-12-18T09:15:00+05:30", updatedAt: "2026-12-28T14:30:00+05:30", nextFollowUpAt: null, summary: "Inquiry closed after a permissions review workshop.", notes: [{ id: "note-05", at: "2026-12-28T14:30:00+05:30", authorName: "Ananya Gupta", body: "Marked won after the review session; onboarding handled separately." }], tags: ["agents", "permissions"] },
  { id: "inq-09", code: "INQ-1034", subject: "Legacy spreadsheet migration", contactLabel: "Preview contact I", source: "website", status: "lost", priority: "low", ownerId: "emp-02", createdAt: "2026-12-12T13:00:00+05:30", updatedAt: "2026-12-22T10:00:00+05:30", nextFollowUpAt: null, summary: "Inquiry closed as lost — timeline did not fit.", notes: [], tags: ["migration"] },
  { id: "inq-10", code: "INQ-1043", subject: "System status notifications", contactLabel: "Preview contact J", source: "whatsapp", status: "new", priority: "low", ownerId: null, createdAt: "2026-12-31T09:48:00+05:30", updatedAt: "2026-12-31T09:48:00+05:30", nextFollowUpAt: null, summary: "Asked whether the console surfaces backend health alerts.", notes: [], tags: ["system-health"] },
];

/* ------------------------------------------------------------------ */
/* Projects                                                            */
/* ------------------------------------------------------------------ */

export const PREVIEW_PROJECTS: Project[] = [
  {
    id: "prj-01", code: "PRJ-01", name: "Attendance Operations Rollout", summary: "Move daily attendance capture and exception handling into the company console.", status: "active", health: "on_track", progress: 62, ownerId: "emp-02", ownerName: "Diya Sharma", startDate: "2026-11-03", targetDate: "2027-01-29", tags: ["attendance", "operations"],
    milestones: [
      { id: "ms-01", name: "Exception rules defined", dueDate: "2026-11-28", status: "done" },
      { id: "ms-02", name: "Supervisor review flow", dueDate: "2026-12-19", status: "done" },
      { id: "ms-03", name: "Weekly summary export", dueDate: "2027-01-16", status: "in_progress" },
      { id: "ms-04", name: "Rollout to all sites", dueDate: "2027-01-29", status: "planned" },
    ],
  },
  {
    id: "prj-02", code: "PRJ-02", name: "WhatsApp Inbox Consolidation", summary: "Unify customer threads, templates and send approvals into one guarded inbox.", status: "active", health: "watch", progress: 48, ownerId: "emp-09", ownerName: "Arjun Verma", startDate: "2026-11-17", targetDate: "2027-02-12", tags: ["whatsapp", "customer-ops"],
    milestones: [
      { id: "ms-05", name: "Thread view prototype", dueDate: "2026-12-05", status: "done" },
      { id: "ms-06", name: "Template approval workflow", dueDate: "2027-01-08", status: "blocked" },
      { id: "ms-07", name: "Send permission checks", dueDate: "2027-01-22", status: "in_progress" },
      { id: "ms-08", name: "Provider integration go-live", dueDate: "2027-02-12", status: "planned" },
    ],
  },
  {
    id: "prj-03", code: "PRJ-03", name: "Techie Orchestration v2", summary: "Queues, retry semantics and approval gates for the orchestration console.", status: "active", health: "on_track", progress: 71, ownerId: "emp-07", ownerName: "Vivaan Patel", startDate: "2026-10-06", targetDate: "2027-01-23", tags: ["orchestration", "techie"],
    milestones: [
      { id: "ms-09", name: "Queue model finalised", dueDate: "2026-10-30", status: "done" },
      { id: "ms-10", name: "Retry policy shipped", dueDate: "2026-11-27", status: "done" },
      { id: "ms-11", name: "Approval-gated steps", dueDate: "2027-01-09", status: "in_progress" },
      { id: "ms-12", name: "Operator runbook", dueDate: "2027-01-23", status: "planned" },
    ],
  },
  {
    id: "prj-04", code: "PRJ-04", name: "Inquiry Pipeline Cleanup", summary: "Standardise inquiry sources, owners and follow-up cadence.", status: "planning", health: "on_track", progress: 12, ownerId: "emp-02", ownerName: "Diya Sharma", startDate: "2026-12-15", targetDate: "2027-02-27", tags: ["inquiries", "operations"],
    milestones: [
      { id: "ms-13", name: "Source taxonomy agreed", dueDate: "2027-01-10", status: "in_progress" },
      { id: "ms-14", name: "Ownership rotation", dueDate: "2027-01-31", status: "planned" },
      { id: "ms-15", name: "Follow-up SLA review", dueDate: "2027-02-27", status: "planned" },
    ],
  },
  {
    id: "prj-05", code: "PRJ-05", name: "Internal Ops Console", summary: "Consolidated console shell with navigation, search and state handling.", status: "on_hold", health: "blocked", progress: 35, ownerId: "emp-03", ownerName: "Kabir Nair", startDate: "2026-12-01", targetDate: "2027-03-06", tags: ["platform", "console"],
    milestones: [
      { id: "ms-16", name: "Navigation shell", dueDate: "2026-12-12", status: "done" },
      { id: "ms-17", name: "Auth provider selection", dueDate: "2027-01-15", status: "blocked" },
      { id: "ms-18", name: "Role-based action guards", dueDate: "2027-02-06", status: "planned" },
    ],
  },
  {
    id: "prj-06", code: "PRJ-06", name: "Quarterly Compliance Pack", summary: "Assemble approval and audit evidence for the quarterly review.", status: "completed", health: "on_track", progress: 100, ownerId: "emp-11", ownerName: "Neel Joshi", startDate: "2026-10-01", targetDate: "2026-12-20", tags: ["compliance", "audit"],
    milestones: [
      { id: "ms-19", name: "Evidence checklist", dueDate: "2026-10-24", status: "done" },
      { id: "ms-20", name: "Approval records collated", dueDate: "2026-11-21", status: "done" },
      { id: "ms-21", name: "Review sign-off", dueDate: "2026-12-20", status: "done" },
    ],
  },
];

/* ------------------------------------------------------------------ */
/* Tasks                                                               */
/* ------------------------------------------------------------------ */

export const PREVIEW_TASKS: Task[] = [
  { id: "tsk-01", code: "TSK-101", title: "Define weekly attendance summary fields", description: "Agree the columns shown in the weekly attendance export and on screen.", projectId: "prj-01", projectName: "Attendance Operations Rollout", status: "in_progress", priority: "high", assigneeId: "emp-02", assigneeName: "Diya Sharma", dueDate: "2027-01-06", createdAt: "2026-12-18T10:00:00+05:30", updatedAt: "2026-12-30T09:20:00+05:30", createdBy: "Diya Sharma" },
  { id: "tsk-02", code: "TSK-102", title: "Highlight late arrivals over grace window", description: "Mark check-ins beyond the 15-minute grace window as exceptions.", projectId: "prj-01", projectName: "Attendance Operations Rollout", status: "review", priority: "medium", assigneeId: "emp-05", assigneeName: "Rohan Iyer", dueDate: "2027-01-08", createdAt: "2026-12-19T11:30:00+05:30", updatedAt: "2026-12-30T15:05:00+05:30", createdBy: "Diya Sharma" },
  { id: "tsk-03", code: "TSK-103", title: "Draft send-confirmation copy for WhatsApp", description: "Short copy explaining that a send requires confirmation and permission.", projectId: "prj-02", projectName: "WhatsApp Inbox Consolidation", status: "in_progress", priority: "urgent", assigneeId: "emp-09", assigneeName: "Arjun Verma", dueDate: "2027-01-03", createdAt: "2026-12-20T09:15:00+05:30", updatedAt: "2026-12-31T08:50:00+05:30", createdBy: "Arjun Verma" },
  { id: "tsk-04", code: "TSK-104", title: "Thread list keyboard navigation", description: "Arrow-key movement across threads with visible focus states.", projectId: "prj-02", projectName: "WhatsApp Inbox Consolidation", status: "done", priority: "medium", assigneeId: "emp-04", assigneeName: "Ishita Rao", dueDate: "2026-12-30", createdAt: "2026-12-08T14:20:00+05:30", updatedAt: "2026-12-30T18:22:00+05:30", createdBy: "Ishita Rao" },
  { id: "tsk-05", code: "TSK-105", title: "Template approval state mapping", description: "Map provider template states to inbox badges.", projectId: "prj-02", projectName: "WhatsApp Inbox Consolidation", status: "blocked", priority: "high", assigneeId: "emp-09", assigneeName: "Arjun Verma", dueDate: "2027-01-09", createdAt: "2026-12-21T10:45:00+05:30", updatedAt: "2026-12-30T17:50:00+05:30", createdBy: "Arjun Verma" },
  { id: "tsk-06", code: "TSK-106", title: "Retry policy for failed steps", description: "Define attempt counts, backoff and who can trigger a retry.", projectId: "prj-03", projectName: "Techie Orchestration v2", status: "done", priority: "high", assigneeId: "emp-07", assigneeName: "Vivaan Patel", dueDate: "2026-11-27", createdAt: "2026-11-02T12:00:00+05:30", updatedAt: "2026-11-27T16:40:00+05:30", createdBy: "Vivaan Patel" },
  { id: "tsk-07", code: "TSK-107", title: "Approval-gate step UI", description: "Show waiting-approval state on workflow runs with a link to Approvals.", projectId: "prj-03", projectName: "Techie Orchestration v2", status: "in_progress", priority: "high", assigneeId: "emp-07", assigneeName: "Vivaan Patel", dueDate: "2027-01-09", createdAt: "2026-12-10T09:30:00+05:30", updatedAt: "2026-12-30T14:02:00+05:30", createdBy: "Vivaan Patel" },
  { id: "tsk-08", code: "TSK-108", title: "Queue depth summary cards", description: "Show queue depth, in-flight and failed counts per queue.", projectId: "prj-03", projectName: "Techie Orchestration v2", status: "todo", priority: "medium", assigneeId: "emp-14", assigneeName: "Zoya Khan", dueDate: "2027-01-14", createdAt: "2026-12-22T13:00:00+05:30", updatedAt: "2026-12-29T10:15:00+05:30", createdBy: "Vivaan Patel" },
  { id: "tsk-09", code: "TSK-109", title: "Retire duplicate inquiry sources", description: "Remove unused source values from the inquiry filter list.", projectId: "prj-04", projectName: "Inquiry Pipeline Cleanup", status: "backlog", priority: "low", assigneeId: null, assigneeName: null, dueDate: "2027-01-20", createdAt: "2026-12-16T11:00:00+05:30", updatedAt: "2026-12-16T11:00:00+05:30", createdBy: "Diya Sharma" },
  { id: "tsk-10", code: "TSK-110", title: "Ownership rotation rota", description: "Draft a weekly inquiry ownership rota for the support team.", projectId: "prj-04", projectName: "Inquiry Pipeline Cleanup", status: "todo", priority: "medium", assigneeId: "emp-10", assigneeName: "Sara Fernandes", dueDate: "2027-01-24", createdAt: "2026-12-23T10:30:00+05:30", updatedAt: "2026-12-28T09:45:00+05:30", createdBy: "Diya Sharma" },
  { id: "tsk-11", code: "TSK-111", title: "Follow-up SLA definition", description: "Agree response windows per inquiry priority.", projectId: "prj-04", projectName: "Inquiry Pipeline Cleanup", status: "backlog", priority: "medium", assigneeId: null, assigneeName: null, dueDate: null, createdAt: "2026-12-29T17:44:00+05:30", updatedAt: "2026-12-29T17:44:00+05:30", createdBy: "Diya Sharma" },
  { id: "tsk-12", code: "TSK-112", title: "Decide auth provider for console", description: "Evaluate options and pick a provider before role-guarded actions go live.", projectId: "prj-05", projectName: "Internal Ops Console", status: "blocked", priority: "urgent", assigneeId: "emp-03", assigneeName: "Kabir Nair", dueDate: "2027-01-15", createdAt: "2026-12-05T10:00:00+05:30", updatedAt: "2026-12-27T15:30:00+05:30", createdBy: "Kabir Nair" },
  { id: "tsk-13", code: "TSK-113", title: "Command palette module search", description: "Jump to any module from the topbar search affordance.", projectId: "prj-05", projectName: "Internal Ops Console", status: "in_progress", priority: "medium", assigneeId: "emp-04", assigneeName: "Ishita Rao", dueDate: "2027-01-12", createdAt: "2026-12-11T12:30:00+05:30", updatedAt: "2026-12-29T16:10:00+05:30", createdBy: "Kabir Nair" },
  { id: "tsk-14", code: "TSK-114", title: "Error boundary per module", description: "Graceful error state with retry for every data-driven view.", projectId: "prj-05", projectName: "Internal Ops Console", status: "todo", priority: "medium", assigneeId: "emp-05", assigneeName: "Rohan Iyer", dueDate: "2027-01-17", createdAt: "2026-12-11T12:45:00+05:30", updatedAt: "2026-12-28T11:20:00+05:30", createdBy: "Kabir Nair" },
  { id: "tsk-15", code: "TSK-115", title: "Collate Q4 approval records", description: "Export approval decisions and reasons for the compliance pack.", projectId: "prj-06", projectName: "Quarterly Compliance Pack", status: "done", priority: "medium", assigneeId: "emp-11", assigneeName: "Neel Joshi", dueDate: "2026-11-21", createdAt: "2026-10-18T09:00:00+05:30", updatedAt: "2026-11-21T17:00:00+05:30", createdBy: "Neel Joshi" },
  { id: "tsk-16", code: "TSK-116", title: "Review agent tool scopes", description: "Confirm write tools are approval-gated for every production agent.", projectId: "prj-03", projectName: "Techie Orchestration v2", status: "review", priority: "high", assigneeId: "emp-08", assigneeName: "Ananya Gupta", dueDate: "2027-01-05", createdAt: "2026-12-24T15:10:00+05:30", updatedAt: "2026-12-31T09:22:00+05:30", createdBy: "Ananya Gupta" },
  { id: "tsk-17", code: "TSK-117", title: "Support macros for inquiry replies", description: "Draft a first set of reply macros for the support queue.", projectId: null, projectName: null, status: "backlog", priority: "low", assigneeId: "emp-10", assigneeName: "Sara Fernandes", dueDate: "2027-01-27", createdAt: "2026-12-27T10:20:00+05:30", updatedAt: "2026-12-27T10:20:00+05:30", createdBy: "Arjun Verma" },
  { id: "tsk-18", code: "TSK-118", title: "Audit log filter review", description: "Check actor, module and date filter combinations against sample logs.", projectId: "prj-05", projectName: "Internal Ops Console", status: "todo", priority: "low", assigneeId: "emp-14", assigneeName: "Zoya Khan", dueDate: "2027-01-19", createdAt: "2026-12-28T14:00:00+05:30", updatedAt: "2026-12-28T14:00:00+05:30", createdBy: "Kabir Nair" },
];

/* ------------------------------------------------------------------ */
/* Orchestration                                                       */
/* ------------------------------------------------------------------ */

export const PREVIEW_RUNS: WorkflowRun[] = [
  {
    id: "run-09", workflowId: "wf-01", status: "running", triggerLabel: "Manual trigger by Vivaan Patel", startedAt: "2026-12-31T10:18:00+05:30", finishedAt: null, durationMs: null, attempts: 1, currentStepName: "Route inquiry to owner",
    steps: [
      { id: "st-0901", name: "Receive inquiry webhook", agentId: null, agentName: null, status: "success", startedAt: "2026-12-31T10:18:00+05:30", durationMs: 220, attempt: 1, note: null, outputSummary: "Payload accepted · inquiry INQ-1043" },
      { id: "st-0902", name: "Classify inquiry intent", agentId: "agt-01", agentName: "Techie · Intake Router", status: "success", startedAt: "2026-12-31T10:18:01+05:30", durationMs: 1840, attempt: 1, note: null, outputSummary: "Intent: status_notifications · confidence 0.86" },
      { id: "st-0903", name: "Route inquiry to owner", agentId: "agt-01", agentName: "Techie · Intake Router", status: "running", startedAt: "2026-12-31T10:18:03+05:30", durationMs: null, attempt: 1, note: "Waiting on assignment rules.", outputSummary: null },
    ],
  },
  {
    id: "run-08", workflowId: "wf-04", status: "waiting_approval", triggerLabel: "Schedule · Daily 09:00 IST", startedAt: "2026-12-31T09:00:00+05:30", finishedAt: null, durationMs: null, attempts: 1, currentStepName: "Await supervisor approval",
    steps: [
      { id: "st-0801", name: "Pull open attendance exceptions", agentId: "agt-02", agentName: "Techie · Attendance Auditor", status: "success", startedAt: "2026-12-31T09:00:00+05:30", durationMs: 3120, attempt: 1, note: null, outputSummary: "3 exceptions collated" },
      { id: "st-0802", name: "Draft supervisor digest", agentId: "agt-02", agentName: "Techie · Attendance Auditor", status: "success", startedAt: "2026-12-31T09:00:04+05:30", durationMs: 2260, attempt: 1, note: null, outputSummary: "Digest draft ready" },
      { id: "st-0803", name: "Await supervisor approval", agentId: null, agentName: null, status: "waiting_approval", startedAt: "2026-12-31T09:00:07+05:30", durationMs: null, attempt: 1, note: "Approval gate apr-01 is pending.", outputSummary: null },
    ],
  },
  {
    id: "run-07", workflowId: "wf-01", status: "succeeded", triggerLabel: "Webhook · inquiry.created", startedAt: "2026-12-30T14:02:00+05:30", finishedAt: "2026-12-30T14:02:11+05:30", durationMs: 11040, attempts: 2,
    steps: [
      { id: "st-0701", name: "Receive inquiry webhook", agentId: null, agentName: null, status: "success", startedAt: "2026-12-30T14:02:00+05:30", durationMs: 190, attempt: 1, note: null, outputSummary: "Payload accepted · inquiry INQ-1042" },
      { id: "st-0702", name: "Classify inquiry intent", agentId: "agt-01", agentName: "Techie · Intake Router", status: "failed", startedAt: "2026-12-30T14:02:01+05:30", durationMs: 5020, attempt: 1, note: "Model endpoint timed out.", outputSummary: null },
      { id: "st-0703", name: "Classify inquiry intent", agentId: "agt-01", agentName: "Techie · Intake Router", status: "success", startedAt: "2026-12-30T14:02:07+05:30", durationMs: 3010, attempt: 2, note: "Retry attempt 2.", outputSummary: "Intent: attendance_reporting · confidence 0.91" },
      { id: "st-0704", name: "Route inquiry to owner", agentId: "agt-01", agentName: "Techie · Intake Router", status: "success", startedAt: "2026-12-30T14:02:10+05:30", durationMs: 820, attempt: 1, note: "Assigned to Sara Fernandes.", outputSummary: "Owner set · inquiry INQ-1042" },
    ],
  },
  {
    id: "run-06", workflowId: "wf-02", status: "succeeded", triggerLabel: "Schedule · Hourly", startedAt: "2026-12-30T13:00:00+05:30", finishedAt: "2026-12-30T13:04:42+05:30", durationMs: 282000, attempts: 1,
    steps: [
      { id: "st-0601", name: "Collect due follow-ups", agentId: "agt-03", agentName: "Techie · Follow-up Drafter", status: "success", startedAt: "2026-12-30T13:00:00+05:30", durationMs: 42100, attempt: 1, note: null, outputSummary: "4 inquiries due for follow-up" },
      { id: "st-0602", name: "Draft follow-up messages", agentId: "agt-03", agentName: "Techie · Follow-up Drafter", status: "success", startedAt: "2026-12-30T13:01:10+05:30", durationMs: 186400, attempt: 1, note: null, outputSummary: "4 drafts created · held for human review" },
      { id: "st-0603", name: "Queue drafts for approval", agentId: null, agentName: null, status: "success", startedAt: "2026-12-30T13:04:30+05:30", durationMs: 680, attempt: 1, note: null, outputSummary: "Queued to approvals" },
    ],
  },
  {
    id: "run-05", workflowId: "wf-03", status: "failed", triggerLabel: "Schedule · Daily 08:30 IST", startedAt: "2026-12-31T08:30:00+05:30", finishedAt: "2026-12-31T08:31:05+05:30", durationMs: 65000, attempts: 2, currentStepName: "Fetch attendance sheet",
    steps: [
      { id: "st-0501", name: "Open payroll period", agentId: null, agentName: null, status: "success", startedAt: "2026-12-31T08:30:00+05:30", durationMs: 420, attempt: 1, note: null, outputSummary: "Period 2026-12 opened" },
      { id: "st-0502", name: "Fetch attendance sheet", agentId: "agt-05", agentName: "Techie · Data Sync", status: "failed", startedAt: "2026-12-31T08:30:01+05:30", durationMs: 30000, attempt: 2, note: "Connector timeout after 2 attempts.", outputSummary: null },
      { id: "st-0503", name: "Normalise attendance rows", agentId: "agt-05", agentName: "Techie · Data Sync", status: "pending", startedAt: null, durationMs: null, attempt: 0, note: null, outputSummary: null },
      { id: "st-0504", name: "Post digest to operations", agentId: null, agentName: null, status: "pending", startedAt: null, durationMs: null, attempt: 0, note: null, outputSummary: null },
    ],
  },
  {
    id: "run-04", workflowId: "wf-03", status: "succeeded", triggerLabel: "Schedule · Daily 08:30 IST", startedAt: "2026-12-30T08:30:00+05:30", finishedAt: "2026-12-30T08:32:14+05:30", durationMs: 134000, attempts: 1,
    steps: [
      { id: "st-0401", name: "Open payroll period", agentId: null, agentName: null, status: "success", startedAt: "2026-12-30T08:30:00+05:30", durationMs: 390, attempt: 1, note: null, outputSummary: "Period 2026-12 opened" },
      { id: "st-0402", name: "Fetch attendance sheet", agentId: "agt-05", agentName: "Techie · Data Sync", status: "success", startedAt: "2026-12-30T08:30:01+05:30", durationMs: 61200, attempt: 1, note: null, outputSummary: "128 rows fetched" },
      { id: "st-0403", name: "Normalise attendance rows", agentId: "agt-05", agentName: "Techie · Data Sync", status: "success", startedAt: "2026-12-30T08:31:02+05:30", durationMs: 40100, attempt: 1, note: null, outputSummary: "128 rows normalised · 2 exceptions" },
      { id: "st-0404", name: "Post digest to operations", agentId: null, agentName: null, status: "success", startedAt: "2026-12-30T08:31:42+05:30", durationMs: 32000, attempt: 1, note: null, outputSummary: "Digest delivered to operations queue" },
    ],
  },
  {
    id: "run-03", workflowId: "wf-05", status: "queued", triggerLabel: "Event · monthly.close", startedAt: "2026-12-31T10:25:00+05:30", finishedAt: null, durationMs: null, attempts: 0, currentStepName: "Queued",
    steps: [
      { id: "st-0301", name: "Load compliance checklist", agentId: "agt-06", agentName: "Techie · Compliance Checker", status: "pending", startedAt: null, durationMs: null, attempt: 0, note: "Agent is disabled — run is queued and will not start until enabled.", outputSummary: null },
    ],
  },
  {
    id: "run-02", workflowId: "wf-02", status: "cancelled", triggerLabel: "Schedule · Hourly", startedAt: "2026-12-29T15:00:00+05:30", finishedAt: "2026-12-29T15:00:09+05:30", durationMs: 9120, attempts: 1,
    steps: [
      { id: "st-0201", name: "Collect due follow-ups", agentId: "agt-03", agentName: "Techie · Follow-up Drafter", status: "success", startedAt: "2026-12-29T15:00:00+05:30", durationMs: 8800, attempt: 1, note: null, outputSummary: "0 inquiries due" },
      { id: "st-0202", name: "Draft follow-up messages", agentId: "agt-03", agentName: "Techie · Follow-up Drafter", status: "skipped", startedAt: null, durationMs: null, attempt: 0, note: "Cancelled by operator: no due follow-ups.", outputSummary: null },
    ],
  },
];

export const PREVIEW_WORKFLOWS: Workflow[] = [
  { id: "wf-01", name: "Inquiry intake router", description: "Classifies inbound inquiries and assigns an owner.", triggerType: "webhook", triggerDetail: "inquiry.created", status: "active", approvalGate: false, queue: "techie-intake", lastRunAt: "2026-12-31T10:18:00+05:30", runIds: ["run-09", "run-07"] },
  { id: "wf-02", name: "Follow-up drafter", description: "Drafts follow-up messages for due inquiries and holds them for human review.", triggerType: "schedule", triggerDetail: "Hourly at :00", status: "active", approvalGate: true, queue: "techie-draft", lastRunAt: "2026-12-30T13:00:00+05:30", runIds: ["run-06", "run-02"] },
  { id: "wf-03", name: "Daily attendance digest", description: "Fetches, normalises and posts the daily attendance digest.", triggerType: "schedule", triggerDetail: "Daily 08:30 IST", status: "active", approvalGate: false, queue: "techie-sync", lastRunAt: "2026-12-31T08:30:00+05:30", runIds: ["run-05", "run-04"] },
  { id: "wf-04", name: "Attendance exception escalation", description: "Collates exceptions and waits for supervisor approval before notifying.", triggerType: "schedule", triggerDetail: "Daily 09:00 IST", status: "active", approvalGate: true, queue: "techie-attendance", lastRunAt: "2026-12-31T09:00:00+05:30", runIds: ["run-08"] },
  { id: "wf-05", name: "Monthly compliance pack", description: "Assembles approval and audit evidence for compliance review.", triggerType: "event", triggerDetail: "monthly.close", status: "paused", approvalGate: true, queue: "techie-compliance", lastRunAt: null, runIds: ["run-03"] },
];

export const PREVIEW_QUEUES: QueueSummary[] = [
  { id: "q-01", name: "techie-intake", depth: 2, inFlight: 1, failed24h: 1, paused: false, consumers: 2 },
  { id: "q-02", name: "techie-attendance", depth: 1, inFlight: 0, failed24h: 0, paused: false, consumers: 1 },
  { id: "q-03", name: "techie-sync", depth: 4, inFlight: 0, failed24h: 2, paused: false, consumers: 1 },
  { id: "q-04", name: "techie-compliance", depth: 1, inFlight: 0, failed24h: 0, paused: true, consumers: 0 },
];

/* ------------------------------------------------------------------ */
/* AI Agents                                                           */
/* ------------------------------------------------------------------ */

export const PREVIEW_AGENTS: Agent[] = [
  {
    id: "agt-01", name: "Techie · Intake Router", role: "Inquiry routing", purpose: "Classifies inbound inquiries and assigns them to the right owner.", status: "online", enabled: true, runtimeLabel: "Preview runtime · routing profile",
    capabilities: ["Intent classification", "Owner assignment suggestion", "Source tagging"],
    tools: [{ name: "inquiries.read", access: "read" }, { name: "inquiries.assign", access: "approval_required" }],
    workflowIds: ["wf-01"], lastHeartbeatAt: "2026-12-31T10:19:00+05:30",
    recentRuns: [{ runId: "run-09", workflowName: "Inquiry intake router", status: "running", at: "2026-12-31T10:18:00+05:30" }, { runId: "run-07", workflowName: "Inquiry intake router", status: "succeeded", at: "2026-12-30T14:02:00+05:30" }],
  },
  {
    id: "agt-02", name: "Techie · Attendance Auditor", role: "Attendance exceptions", purpose: "Finds attendance exceptions and drafts supervisor digests.", status: "online", enabled: true, runtimeLabel: "Preview runtime · review profile",
    capabilities: ["Exception detection", "Digest drafting"],
    tools: [{ name: "attendance.read", access: "read" }, { name: "attendance.correct", access: "approval_required" }],
    workflowIds: ["wf-04"], lastHeartbeatAt: "2026-12-31T10:16:00+05:30",
    recentRuns: [{ runId: "run-08", workflowName: "Attendance exception escalation", status: "waiting_approval", at: "2026-12-31T09:00:00+05:30" }],
  },
  {
    id: "agt-03", name: "Techie · Follow-up Drafter", role: "Inquiry follow-ups", purpose: "Drafts follow-up messages for due inquiries; never sends them.", status: "idle", enabled: true, runtimeLabel: "Preview runtime · drafting profile",
    capabilities: ["Message drafting", "Follow-up scheduling"],
    tools: [{ name: "inquiries.read", access: "read" }, { name: "whatsapp.draft", access: "read" }],
    workflowIds: ["wf-02"], lastHeartbeatAt: "2026-12-31T09:55:00+05:30",
    recentRuns: [{ runId: "run-06", workflowName: "Follow-up drafter", status: "succeeded", at: "2026-12-30T13:00:00+05:30" }, { runId: "run-02", workflowName: "Follow-up drafter", status: "cancelled", at: "2026-12-29T15:00:00+05:30" }],
  },
  {
    id: "agt-04", name: "Techie · Workflow Supervisor", role: "Run supervision", purpose: "Watches workflow runs, flags stalls and proposes retries.", status: "degraded", enabled: true, runtimeLabel: "Preview runtime · supervisor profile",
    capabilities: ["Stall detection", "Retry proposal", "Failure summary"],
    tools: [{ name: "workflows.read", access: "read" }, { name: "workflows.retry", access: "approval_required" }],
    workflowIds: ["wf-03", "wf-05"], lastHeartbeatAt: "2026-12-31T10:02:00+05:30",
    recentRuns: [{ runId: "run-05", workflowName: "Daily attendance digest", status: "failed", at: "2026-12-31T08:30:00+05:30" }],
  },
  {
    id: "agt-05", name: "Techie · Data Sync", role: "Data synchronisation", purpose: "Fetches and normalises operational data for digests.", status: "offline", enabled: true, runtimeLabel: "Preview runtime · sync profile",
    capabilities: ["Connector fetch", "Row normalisation"],
    tools: [{ name: "attendance.sync", access: "write" }],
    workflowIds: ["wf-03"], lastHeartbeatAt: "2026-12-31T05:40:00+05:30",
    recentRuns: [{ runId: "run-05", workflowName: "Daily attendance digest", status: "failed", at: "2026-12-31T08:30:00+05:30" }, { runId: "run-04", workflowName: "Daily attendance digest", status: "succeeded", at: "2026-12-30T08:30:00+05:30" }],
  },
  {
    id: "agt-06", name: "Techie · Compliance Checker", role: "Compliance evidence", purpose: "Checks approval and audit evidence against the monthly checklist.", status: "disabled", enabled: false, runtimeLabel: "Preview runtime · compliance profile",
    capabilities: ["Checklist matching", "Evidence summary"],
    tools: [{ name: "audit.read", access: "read" }, { name: "approvals.read", access: "read" }],
    workflowIds: ["wf-05"], lastHeartbeatAt: "2026-12-20T17:30:00+05:30",
    recentRuns: [],
  },
];

/* ------------------------------------------------------------------ */
/* Integrations                                                        */
/* ------------------------------------------------------------------ */

export const PREVIEW_INTEGRATIONS: Integration[] = [
  { id: "int-01", name: "WhatsApp Business API", category: "Messaging", description: "Message threads, templates and delivery status for customer conversations.", status: "action_required", health: "warning", lastSyncAt: "2026-12-31T09:52:00+05:30", authMode: "Server-side provider token (never sent to browser)", scopes: ["messages.read", "messages.send", "templates.manage"], note: "Template followup_reminder_v2 pending provider review." },
  { id: "int-02", name: "Email Delivery", category: "Communication", description: "Transactional email delivery for notifications and digests.", status: "connected", health: "healthy", lastSyncAt: "2026-12-31T10:05:00+05:30", authMode: "Server-side API key (environment-configured)", scopes: ["email.send", "delivery.status"], note: null },
  { id: "int-03", name: "HR Directory", category: "People", description: "System of record for employee profiles, departments and reporting lines.", status: "degraded", health: "warning", lastSyncAt: "2026-12-31T06:20:00+05:30", authMode: "OAuth 2.0 (server-side refresh)", scopes: ["employees.read", "departments.read"], note: "Last sync completed with 2 record warnings." },
  { id: "int-04", name: "Calendar Sync", category: "Productivity", description: "Working hours and holiday calendar used by attendance summaries.", status: "connected", health: "healthy", lastSyncAt: "2026-12-31T10:00:00+05:30", authMode: "OAuth 2.0 (server-side refresh)", scopes: ["calendar.read", "holidays.read"], note: null },
  { id: "int-05", name: "Object Storage", category: "Storage", description: "Document attachments referenced by projects and approvals.", status: "connected", health: "healthy", lastSyncAt: "2026-12-31T09:45:00+05:30", authMode: "Workload identity (server-side)", scopes: ["objects.read", "objects.write"], note: null },
  { id: "int-06", name: "Payments Gateway", category: "Finance", description: "Payment status for won inquiries where a deposit is recorded.", status: "disconnected", health: "unknown", lastSyncAt: null, authMode: "Not connected", scopes: [], note: "Not connected in this workspace." },
  { id: "int-07", name: "Analytics Warehouse", category: "Analytics", description: "Historical reporting extracts for attendance and inquiry trends.", status: "connected", health: "critical", lastSyncAt: "2026-12-29T23:00:00+05:30", authMode: "Server-side credentials (environment-configured)", scopes: ["exports.write", "tables.read"], note: "Last two scheduled exports did not complete." },
];

/* ------------------------------------------------------------------ */
/* Approvals                                                           */
/* ------------------------------------------------------------------ */

export const PREVIEW_APPROVALS: Approval[] = [
  {
    id: "apr-01", code: "APR-201", title: "Release attendance digest to all supervisors", type: "Workflow gate", requesterName: "Techie · Attendance Auditor", requesterRole: "Automated workflow", requestedAt: "2026-12-31T09:00:07+05:30", risk: "medium", status: "pending", capability: "orchestration.control",
    summary: "Workflow run-08 is waiting at an approval gate before distributing the exception digest.", details: [{ label: "Workflow", value: "Attendance exception escalation (wf-04)" }, { label: "Run", value: "run-08" }, { label: "Exceptions included", value: "3" }, { label: "Recipients", value: "Operations supervisors (preview distribution list)" }], diff: [],
  },
  {
    id: "apr-02", code: "APR-202", title: "Resume paused orchestration workflow wf-02", type: "Workflow control", requesterName: "Vivaan Patel", requesterRole: "Automation Specialist", requestedAt: "2026-12-31T09:30:00+05:30", risk: "high", status: "pending", capability: "orchestration.control",
    summary: "wf-02 was paused after a queue backlog; requester wants to resume the hourly trigger.", details: [{ label: "Workflow", value: "Follow-up drafter (wf-02)" }, { label: "Current status", value: "Active with approval gate" }, { label: "Queue", value: "techie-draft" }], diff: [{ label: "Trigger state", before: "Paused by operations", after: "Hourly at :00 (active)" }],
  },
  {
    id: "apr-03", code: "APR-203", title: "Send follow-up message draft to inquiry INQ-1039", type: "WhatsApp send", requesterName: "Techie · Follow-up Drafter", requesterRole: "Automated workflow", requestedAt: "2026-12-30T13:04:30+05:30", risk: "high", status: "pending", capability: "whatsapp.send",
    summary: "Draft prepared for human review. Nothing is sent until an authorized user confirms.", details: [{ label: "Recipient", value: "Preview contact D (thread th-02)" }, { label: "Template", value: "followup_reminder_v1" }, { label: "Channel", value: "WhatsApp" }], diff: [{ label: "Message", before: "(no message)", after: "Hello, following up on the proposal we shared for the task board. Is this week suitable for a short review call?" }],
  },
  {
    id: "apr-04", code: "APR-204", title: "Deactivate employee record emp-13", type: "Employee change", requesterName: "Tara Menon", requesterRole: "People Operations", requestedAt: "2026-12-30T11:15:00+05:30", risk: "critical", status: "pending", capability: "employees.manage",
    summary: "Requests deactivation of an already inactive record after offboarding was confirmed.", details: [{ label: "Employee", value: "Aditya Kulkarni (GG-013)" }, { label: "Current status", value: "Inactive" }, { label: "Reports affected", value: "Attendance summaries exclude inactive records" }], diff: [{ label: "Status", before: "Inactive", after: "Inactive (locked)" }],
  },
  {
    id: "apr-05", code: "APR-205", title: "Bulk attendance correction for 29 Dec 2026", type: "Attendance correction", requesterName: "Diya Sharma", requesterRole: "Operations Manager", requestedAt: "2026-12-30T11:02:00+05:30", risk: "low", status: "approved", capability: "attendance.manage",
    summary: "Approved correction for a late-arrival flag with a verified site register.", details: [{ label: "Records", value: "1" }, { label: "Decision reason", value: "Verified against site register" }, { label: "Decided by", value: "Preview approver (Operations Manager)" }], diff: [{ label: "Attendance status · emp-10 · 2026-12-29", before: "Late (10:04)", after: "Present (10:04)" }],
  },
  {
    id: "apr-06", code: "APR-206", title: "Reconnect object storage integration", type: "Integration change", requesterName: "Kabir Nair", requesterRole: "Engineering Lead", requestedAt: "2026-12-29T16:40:00+05:30", risk: "medium", status: "rejected", capability: "integrations.manage",
    summary: "Rejected because the requested scope change was not documented.", details: [{ label: "Integration", value: "Object Storage (int-05)" }, { label: "Decision reason", value: "Scope change not documented in the request" }, { label: "Decided by", value: "Preview approver (Admin)" }], diff: [{ label: "Scopes", before: "objects.read, objects.write", after: "objects.read, objects.write, objects.admin" }],
  },
];

/* ------------------------------------------------------------------ */
/* Audit Logs                                                          */
/* ------------------------------------------------------------------ */

const RAW_AUDIT_LOGS: Omit<AuditEntry, "auditRef">[] = [
  { id: "aud-16", at: "2026-12-31T10:12:00+05:30", actorName: "Arjun Verma", actorRole: "Customer Support Lead", action: "whatsapp.template.submit", module: "whatsapp", targetType: "WhatsApp template", targetId: "tpl-03", targetLabel: "followup_reminder_v2", result: "pending", metadata: [{ label: "Provider review", value: "Submitted" }, { label: "Channel", value: "WhatsApp Business API" }], before: "Draft", after: "Pending review" },
  { id: "aud-15", at: "2026-12-31T09:58:00+05:30", actorName: "Techie Scheduler", actorRole: "System", action: "orchestration.run.failed", module: "orchestration", targetType: "Workflow run", targetId: "run-05", targetLabel: "Daily attendance digest", result: "failed", metadata: [{ label: "Attempt", value: "2 of 2" }, { label: "Failed step", value: "Fetch attendance sheet" }], before: "Running", after: "Failed" },
  { id: "aud-14", at: "2026-12-31T09:41:00+05:30", actorName: "Diya Sharma", actorRole: "Operations Manager", action: "attendance.exception.flag", module: "attendance", targetType: "Employee", targetId: "emp-05", targetLabel: "Rohan Iyer", result: "success", metadata: [{ label: "Date", value: "2026-12-30" }, { label: "Reason", value: "Unplanned absence" }], before: null, after: "Absent" },
  { id: "aud-13", at: "2026-12-31T09:30:00+05:30", actorName: "Vivaan Patel", actorRole: "Automation Specialist", action: "approval.request.create", module: "approvals", targetType: "Approval", targetId: "apr-02", targetLabel: "APR-202", result: "pending", metadata: [{ label: "Risk", value: "High" }, { label: "Type", value: "Workflow control" }], before: null, after: "Pending" },
  { id: "aud-12", at: "2026-12-31T09:12:00+05:30", actorName: "Arjun Verma", actorRole: "Customer Support Lead", action: "inquiry.assign", module: "inquiries", targetType: "Inquiry", targetId: "inq-01", targetLabel: "INQ-1042", result: "success", metadata: [{ label: "Assignee", value: "Sara Fernandes" }, { label: "Status", value: "New → Contacted" }], before: "Unassigned", after: "Sara Fernandes" },
  { id: "aud-11", at: "2026-12-31T08:45:00+05:30", actorName: "System Monitor", actorRole: "System", action: "integration.health.degraded", module: "integrations", targetType: "Integration", targetId: "int-01", targetLabel: "WhatsApp Business API", result: "failed", metadata: [{ label: "Previous", value: "Connected" }, { label: "Reason", value: "Sync window exceeded" }], before: "Connected", after: "Action required" },
  { id: "aud-10", at: "2026-12-30T18:22:00+05:30", actorName: "Ishita Rao", actorRole: "Senior Software Engineer", action: "task.status.change", module: "tasks", targetType: "Task", targetId: "tsk-04", targetLabel: "TSK-104", result: "success", metadata: [{ label: "Project", value: "WhatsApp Inbox Consolidation" }], before: "review", after: "done" },
  { id: "aud-09", at: "2026-12-30T17:50:00+05:30", actorName: "Diya Sharma", actorRole: "Operations Manager", action: "project.milestone.block", module: "projects", targetType: "Project", targetId: "prj-02", targetLabel: "WhatsApp Inbox Consolidation", result: "success", metadata: [{ label: "Milestone", value: "Template approval workflow" }], before: "in_progress", after: "blocked" },
  { id: "aud-08", at: "2026-12-30T16:05:00+05:30", actorName: "Tara Menon", actorRole: "People Operations", action: "employee.status.change", module: "employees", targetType: "Employee", targetId: "emp-06", targetLabel: "Meera Krishnan", result: "success", metadata: [{ label: "Reason", value: "Approved leave" }], before: "active", after: "on_leave" },
  { id: "aud-07", at: "2026-12-30T15:18:00+05:30", actorName: "Ananya Gupta", actorRole: "AI Operations Analyst", action: "agent.config.update", module: "agents", targetType: "Agent", targetId: "agt-04", targetLabel: "Techie · Workflow Supervisor", result: "success", metadata: [{ label: "Changed", value: "Tool scope" }], before: "workflows.retry: write", after: "workflows.retry: approval_required" },
  { id: "aud-06", at: "2026-12-30T14:02:00+05:30", actorName: "Vivaan Patel", actorRole: "Automation Specialist", action: "orchestration.run.retry", module: "orchestration", targetType: "Workflow run", targetId: "run-07", targetLabel: "Inquiry intake router", result: "success", metadata: [{ label: "From step", value: "Classify inquiry intent" }, { label: "Attempt", value: "2" }], before: "failed", after: "succeeded" },
  { id: "aud-05", at: "2026-12-30T12:40:00+05:30", actorName: "Anonymous (no session)", actorRole: "Unauthenticated", action: "whatsapp.message.send", module: "whatsapp", targetType: "Thread", targetId: "th-03", targetLabel: "Thread th-03", result: "denied", metadata: [{ label: "Reason", value: "No authenticated session" }, { label: "Message body", value: "Not recorded" }], before: null, after: null },
  { id: "aud-04", at: "2026-12-30T11:26:00+05:30", actorName: "Preview approver", actorRole: "Operations Manager", action: "approval.decision.approve", module: "approvals", targetType: "Approval", targetId: "apr-05", targetLabel: "APR-205", result: "success", metadata: [{ label: "Reason", value: "Verified against site register" }], before: "pending", after: "approved" },
  { id: "aud-03", at: "2026-12-30T10:15:00+05:30", actorName: "Neel Joshi", actorRole: "Finance & Compliance", action: "audit.export.request", module: "audit-logs", targetType: "Workspace", targetId: "ws-01", targetLabel: "Workspace audit trail", result: "denied", metadata: [{ label: "Reason", value: "No export API connected" }], before: null, after: null },
  { id: "aud-02", at: "2026-12-29T15:30:00+05:30", actorName: "Aarav Mehta", actorRole: "Head of Operations", action: "workspace.setting.update", module: "settings", targetType: "Workspace", targetId: "ws-01", targetLabel: "Workspace", result: "success", metadata: [{ label: "Setting", value: "weekStart" }], before: "sunday", after: "monday" },
  { id: "aud-01", at: "2026-12-29T11:05:00+05:30", actorName: "System Monitor", actorRole: "System", action: "system.health.check", module: "system-health", targetType: "Service", targetId: "svc-backend-api", targetLabel: "GritGrid backend API", result: "success", metadata: [{ label: "API", value: "healthy" }, { label: "Database", value: "healthy" }], before: null, after: null },
];

const AUDIT_REF_BY_ID: Record<string, string> = {
  "aud-16": "AUD-2026-1212",
  "aud-15": "AUD-2026-1211",
  "aud-14": "AUD-2026-1210",
  "aud-13": "AUD-2026-1209",
  "aud-12": "AUD-2026-1208",
  "aud-11": "AUD-2026-1207",
  "aud-10": "AUD-2026-1206",
  "aud-09": "AUD-2026-1205",
  "aud-08": "AUD-2026-1204",
  "aud-07": "AUD-2026-1203",
  "aud-06": "AUD-2026-1202",
  "aud-05": "AUD-2026-1201",
  "aud-04": "AUD-2026-1200",
  "aud-03": "AUD-2026-1199",
  "aud-02": "AUD-2026-1197",
  "aud-01": "AUD-2026-1196",
};

export const PREVIEW_AUDIT_LOGS: AuditEntry[] = RAW_AUDIT_LOGS.map((entry) => ({
  ...entry,
  auditRef: AUDIT_REF_BY_ID[entry.id] ?? entry.id.toUpperCase(),
}));

/* ------------------------------------------------------------------ */
/* WhatsApp                                                            */
/* ------------------------------------------------------------------ */

export const PREVIEW_WA_THREADS: WaThread[] = [
  {
    id: "th-01", contactLabel: "Preview contact A", contactRef: "wa-preview-0001", status: "open", assigneeName: "Arjun Verma", unread: 2, lastAt: "2026-12-31T09:52:00+05:30", tags: ["inquiry", "attendance"],
    messages: [
      { id: "m-0101", direction: "inbound", at: "2026-12-31T09:40:00+05:30", body: "Hello, we submitted an inquiry about attendance reporting for three sites. Can you share what the weekly view includes?", status: "received", templateName: null, actorName: null },
      { id: "m-0102", direction: "outbound", at: "2026-12-31T09:46:00+05:30", body: "Thanks for reaching out. The weekly view lists each employee by day with present, absent, late and leave status. I can walk you through it.", status: "delivered", templateName: null, actorName: "Arjun Verma" },
      { id: "m-0103", direction: "inbound", at: "2026-12-31T09:50:00+05:30", body: "That would help. Are exceptions highlighted separately?", status: "received", templateName: null, actorName: null },
      { id: "m-0104", direction: "inbound", at: "2026-12-31T09:52:00+05:30", body: "Also, can supervisors review exceptions before anything is sent?", status: "received", templateName: null, actorName: null },
    ],
  },
  {
    id: "th-02", contactLabel: "Preview contact D", contactRef: "wa-preview-0002", status: "pending", assigneeName: "Sara Fernandes", unread: 0, lastAt: "2026-12-30T13:04:00+05:30", tags: ["inquiry", "proposal"],
    messages: [
      { id: "m-0201", direction: "inbound", at: "2026-12-30T11:20:00+05:30", body: "We reviewed the proposal outline. Could we schedule a short review call this week?", status: "received", templateName: null, actorName: null },
      { id: "m-0202", direction: "outbound", at: "2026-12-30T12:58:00+05:30", body: "Thanks for the update. I have shared the proposal outline and will confirm a slot for the review call.", status: "read", templateName: null, actorName: "Sara Fernandes" },
      { id: "m-0203", direction: "outbound", at: "2026-12-30T13:04:00+05:30", body: "Hello, following up on the proposal we shared for the task board. Is this week suitable for a short review call?", status: "draft", templateName: "followup_reminder_v1", actorName: null },
    ],
  },
  {
    id: "th-03", contactLabel: "Preview contact B", contactRef: "wa-preview-0003", status: "open", assigneeName: "Arjun Verma", unread: 1, lastAt: "2026-12-30T12:38:00+05:30", tags: ["inquiry", "templates"],
    messages: [
      { id: "m-0301", direction: "inbound", at: "2026-12-30T12:10:00+05:30", body: "Can we get a reminder template approved for shift notifications?", status: "received", templateName: null, actorName: null },
      { id: "m-0302", direction: "outbound", at: "2026-12-30T12:22:00+05:30", body: "Yes. Template drafts are reviewed before submission to the provider.", status: "delivered", templateName: null, actorName: "Arjun Verma" },
      { id: "m-0303", direction: "inbound", at: "2026-12-30T12:38:00+05:30", body: "Great — please share the template wording when ready.", status: "received", templateName: null, actorName: null },
    ],
  },
  {
    id: "th-04", contactLabel: "Preview contact J", contactRef: "wa-preview-0004", status: "open", assigneeName: null, unread: 1, lastAt: "2026-12-31T09:48:00+05:30", tags: ["inquiry", "system-health"],
    messages: [
      { id: "m-0401", direction: "inbound", at: "2026-12-31T09:48:00+05:30", body: "Hi, does the company console show backend health alerts anywhere?", status: "received", templateName: null, actorName: null },
    ],
  },
  {
    id: "th-05", contactLabel: "Preview contact E", contactRef: "wa-preview-0005", status: "closed", assigneeName: "Aarav Mehta", unread: 0, lastAt: "2026-12-29T17:10:00+05:30", tags: ["compliance", "audit"],
    messages: [
      { id: "m-0501", direction: "inbound", at: "2026-12-29T16:55:00+05:30", body: "Could you confirm whether approval decisions record a reason?", status: "received", templateName: null, actorName: null },
      { id: "m-0502", direction: "outbound", at: "2026-12-29T17:10:00+05:30", body: "Yes — rejection reasons are mandatory and every decision is written to the audit trail.", status: "read", templateName: null, actorName: "Aarav Mehta" },
    ],
  },
];

export const PREVIEW_WA_TEMPLATES: WaTemplate[] = [
  { id: "tpl-01", name: "followup_reminder_v1", category: "utility", status: "approved", language: "en", updatedAt: "2026-12-04T10:00:00+05:30", bodyPreview: "Hello, following up on the proposal we shared. Is this week suitable for a short review call?" },
  { id: "tpl-02", name: "appointment_confirmation", category: "utility", status: "approved", language: "en", updatedAt: "2026-11-18T15:20:00+05:30", bodyPreview: "Your appointment is confirmed. Reply RESCHEDULE if you need a different slot." },
  { id: "tpl-03", name: "followup_reminder_v2", category: "utility", status: "pending", language: "en", updatedAt: "2026-12-31T10:12:00+05:30", bodyPreview: "Hello, just checking in on our previous message. Let us know if you would like to continue the conversation." },
  { id: "tpl-04", name: "shift_reminder_draft", category: "utility", status: "rejected", language: "en", updatedAt: "2026-12-22T12:05:00+05:30", bodyPreview: "Reminder: your shift starts soon. Please confirm availability." },
];

/* ------------------------------------------------------------------ */
/* Settings                                                            */
/* ------------------------------------------------------------------ */

export const PREVIEW_WORKSPACE_SETTINGS: WorkspaceSettings = {
  workspaceName: "GritGrid Workspace (preview)",
  timezone: "Asia/Kolkata (IST)",
  businessHours: "09:00 – 18:30",
  weekStart: "monday",
  language: "English (India)",
};
