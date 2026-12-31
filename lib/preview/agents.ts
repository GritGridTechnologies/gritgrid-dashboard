import type { Agent, AgentRun } from "@/lib/domain/types";
import { isoAt } from "@/lib/utils";

function runs(seed: string, count: number, now: Date, baseLatency: number, failureEvery: number): AgentRun[] {
  return Array.from({ length: count }, (_, i) => {
    const startedAt = isoAt(i, 9 + (i % 8), (i * 13) % 60, now);
    const failed = failureEvery > 0 && (i + seed.length) % failureEvery === 0;
    return {
      id: `${seed}_run_${i + 1}`,
      startedAt,
      status: failed ? "failed" : "success",
      durationMs: baseLatency + ((i * 137) % 900),
    };
  });
}

export function previewAgents(now: Date = new Date()): Agent[] {
  const raw: Omit<Agent, "runs">[] = [
    {
      id: "agt_inquiry_triage",
      name: "Inquiry Triage Agent",
      purpose: "Classifies inbound inquiries by source, intent and priority, then routes to the right owner.",
      status: "active",
      model: "Routing policy v3",
      capabilities: ["Intent classification", "Priority scoring", "Owner routing"],
      owner: "Priya Nair",
      lastRunAt: isoAt(0, 11, 22, now),
      metrics: { runs7d: 184, successRate: 98.4, avgLatencyMs: 1240, volume7d: 184, costInr7d: null },
    },
    {
      id: "agt_wa_reply",
      name: "WhatsApp Reply Assistant",
      purpose: "Drafts replies to customer WhatsApp threads for human approval. Never sends without approval.",
      status: "active",
      model: "Drafting policy v2",
      capabilities: ["Reply drafting", "Template selection", "Escalation detection"],
      owner: "Farhan Qureshi",
      lastRunAt: isoAt(0, 10, 48, now),
      metrics: { runs7d: 312, successRate: 96.8, avgLatencyMs: 2180, volume7d: 312, costInr7d: null },
    },
    {
      id: "agt_attendance_anomaly",
      name: "Attendance Anomaly Agent",
      purpose: "Flags unusual attendance patterns for supervisor review in the daily digest.",
      status: "active",
      model: "Rules + baseline v1",
      capabilities: ["Anomaly detection", "Digest summarisation"],
      owner: "Neha Kapoor",
      lastRunAt: isoAt(0, 9, 30, now),
      metrics: { runs7d: 7, successRate: 100, avgLatencyMs: 4310, volume7d: 7, costInr7d: null },
    },
    {
      id: "agt_task_planner",
      name: "Task Planner Agent",
      purpose: "Suggests task breakdowns and due dates for new project milestones.",
      status: "paused",
      model: "Planning policy v1",
      capabilities: ["Task breakdown", "Effort estimation"],
      owner: "Vikram Rao",
      lastRunAt: isoAt(4, 16, 10, now),
      metrics: { runs7d: 12, successRate: 91.7, avgLatencyMs: 3620, volume7d: 12, costInr7d: null },
    },
    {
      id: "agt_knowledge_search",
      name: "Operations Knowledge Agent",
      purpose: "Answers internal operations questions from approved handbooks and runbooks.",
      status: "active",
      model: "Retrieval policy v2",
      capabilities: ["Runbook retrieval", "Cited answers"],
      owner: "Ananya Iyer",
      lastRunAt: isoAt(0, 11, 5, now),
      metrics: { runs7d: 96, successRate: 97.9, avgLatencyMs: 1650, volume7d: 96, costInr7d: null },
    },
    {
      id: "agt_report_writer",
      name: "Weekly Report Writer",
      purpose: "Compiles the weekly operations digest from approved metrics.",
      status: "error",
      model: "Summary policy v1",
      capabilities: ["Metric summarisation", "Digest formatting"],
      owner: "Aditya Menon",
      lastRunAt: isoAt(1, 7, 0, now),
      metrics: { runs7d: 1, successRate: 0, avgLatencyMs: 0, volume7d: 1, costInr7d: null },
    },
  ];

  return raw.map((a, idx) => ({
    ...a,
    runs: runs(a.id, 8, now, 1100 + idx * 420, a.status === "error" ? 1 : 9),
  }));
}
