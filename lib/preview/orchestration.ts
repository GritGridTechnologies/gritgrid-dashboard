import type { WorkflowRun, WorkflowStep } from "@/lib/domain/types";
import { isoAt } from "@/lib/utils";

function steps(baseMs: number, spec: [string, WorkflowStep["status"], number | null, number | null, string | null][]): WorkflowStep[] {
  let cursor = baseMs;
  return spec.map(([name, status, durationMs, attempt, error], i) => {
    const startedAt = new Date(cursor).toISOString();
    if (status !== "pending" && durationMs !== null) cursor += durationMs + 400;
    return {
      id: `step_${i + 1}`,
      name,
      status,
      attempt: attempt ?? 1,
      durationMs,
      startedAt: status === "pending" ? null : startedAt,
      error,
    };
  });
}

export function previewWorkflowRuns(now: Date = new Date()): WorkflowRun[] {
  const run1Start = new Date(isoAt(0, 11, 20, now)).getTime();
  const run2Start = new Date(isoAt(0, 10, 5, now)).getTime();
  const run3Start = new Date(isoAt(0, 9, 30, now)).getTime();
  const run4Start = new Date(isoAt(1, 18, 10, now)).getTime();
  const run5Start = new Date(isoAt(1, 15, 45, now)).getTime();
  const run6Start = new Date(isoAt(2, 12, 0, now)).getTime();
  const run7Start = new Date(isoAt(0, 11, 55, now)).getTime();

  const runs: WorkflowRun[] = [
    {
      id: "wf_7f3a91",
      workflowName: "WhatsApp delivery receipt sync",
      trigger: "Schedule · every 5 min",
      queue: "messaging",
      status: "running",
      startedAt: new Date(run7Start).toISOString(),
      finishedAt: null,
      durationMs: null,
      attempts: 1,
      error: null,
      steps: steps(run7Start, [
        ["Fetch pending receipts", "failed", 1840, 2, null],
        ["Normalise status transitions", "retrying", null, 2, "Upstream rate limit (429) — backing off 30s"],
        ["Update message records", "pending", null, null, null],
        ["Emit delivery metrics", "pending", null, null, null],
      ]),
    },
    {
      id: "wf_7f3a90",
      workflowName: "Inquiry intake router",
      trigger: "Webhook · inquiry.created",
      queue: "inquiries",
      status: "success",
      startedAt: new Date(run1Start).toISOString(),
      finishedAt: new Date(run1Start + 8420).toISOString(),
      durationMs: 8420,
      attempts: 1,
      error: null,
      steps: steps(run1Start, [
        ["Validate payload", "success", 220, 1, null],
        ["Classify source and intent", "success", 3150, 1, null],
        ["Assign owner by territory", "success", 640, 1, null],
        ["Notify assignee", "success", 1870, 1, null],
        ["Write audit event", "success", 410, 1, null],
      ]),
    },
    {
      id: "wf_7f3a8f",
      workflowName: "Attendance daily digest",
      trigger: "Schedule · 09:30 IST",
      queue: "workforce",
      status: "success",
      startedAt: new Date(run3Start).toISOString(),
      finishedAt: new Date(run3Start + 14750).toISOString(),
      durationMs: 14750,
      attempts: 1,
      error: null,
      steps: steps(run3Start, [
        ["Load shift roster", "success", 1220, 1, null],
        ["Match punches", "success", 4310, 1, null],
        ["Flag anomalies", "success", 2980, 1, null],
        ["Send supervisor digest", "success", 5120, 1, null],
      ]),
    },
    {
      id: "wf_7f3a8e",
      workflowName: "Invoice reminder dispatch",
      trigger: "Event · invoice.overdue",
      queue: "messaging",
      status: "failed",
      startedAt: new Date(run2Start).toISOString(),
      finishedAt: new Date(run2Start + 12640).toISOString(),
      durationMs: 12640,
      attempts: 3,
      error: "WhatsApp template 'invoice_reminder' is not approved for the configured sender.",
      steps: steps(run2Start, [
        ["Load overdue invoices", "success", 980, 1, null],
        ["Render template variables", "success", 430, 1, null],
        ["Send via WhatsApp Cloud API", "failed", 9210, 3, "Template not approved for sender (HTTP 400, code 132001)"],
        ["Record delivery result", "skipped", null, 1, null],
      ]),
    },
    {
      id: "wf_7f3a8d",
      workflowName: "Lead enrichment",
      trigger: "Webhook · inquiry.created",
      queue: "inquiries",
      status: "success",
      startedAt: new Date(run4Start).toISOString(),
      finishedAt: new Date(run4Start + 5230).toISOString(),
      durationMs: 5230,
      attempts: 1,
      error: null,
      steps: steps(run4Start, [
        ["Normalise company name", "success", 310, 1, null],
        ["Lookup enrichment provider", "success", 2740, 1, null],
        ["Merge firmographics", "success", 890, 1, null],
        ["Update inquiry record", "success", 620, 1, null],
      ]),
    },
    {
      id: "wf_7f3a8c",
      workflowName: "Nightly backup verification",
      trigger: "Schedule · 02:00 IST",
      queue: "platform",
      status: "success",
      startedAt: new Date(run5Start).toISOString(),
      finishedAt: new Date(run5Start + 61240).toISOString(),
      durationMs: 61240,
      attempts: 1,
      error: null,
      steps: steps(run5Start, [
        ["Confirm backup snapshot", "success", 18400, 1, null],
        ["Verify checksum", "success", 24900, 1, null],
        ["Restore spot-check", "success", 14980, 1, null],
        ["Post status report", "success", 2140, 1, null],
      ]),
    },
    {
      id: "wf_7f3a8b",
      workflowName: "Project milestone reminder",
      trigger: "Event · milestone.due_soon",
      queue: "delivery",
      status: "queued",
      startedAt: new Date(run6Start).toISOString(),
      finishedAt: null,
      durationMs: null,
      attempts: 0,
      error: null,
      steps: steps(run6Start, [
        ["Find due milestones", "pending", null, null, null],
        ["Notify project owners", "pending", null, null, null],
      ]),
    },
  ];
  return runs;
}
