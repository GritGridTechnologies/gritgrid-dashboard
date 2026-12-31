"use client";

import { useMemo, useState } from "react";
import { Bot, Cpu, Gauge, Timer, Wallet } from "lucide-react";
import type { Agent, AgentStatus } from "@/lib/domain/types";
import { AGENT_STATUS_TONE } from "@/lib/ui/tones";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/states";
import { formatDateTime, formatDuration, formatNumber, titleCase } from "@/lib/utils";

const STATUSES: (AgentStatus | "all")[] = ["all", "active", "idle", "paused", "error"];

export function AgentsGrid({ agents }: { agents: Agent[] }) {
  const [status, setStatus] = useState<AgentStatus | "all">("all");
  const counts = useMemo(() => {
    const map: Record<string, number> = { all: agents.length };
    for (const a of agents) map[a.status] = (map[a.status] ?? 0) + 1;
    return map;
  }, [agents]);

  const filtered = status === "all" ? agents : agents.filter((a) => a.status === status);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter agents by status">
        {STATUSES.map((s) => (
          <button
            key={s}
            type="button"
            aria-pressed={status === s}
            onClick={() => setStatus(s)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lavender ${
              status === s
                ? "border-brand/40 bg-brand/20 text-lavender"
                : "border-line bg-surface text-muted hover:bg-elevated hover:text-ink"
            }`}
          >
            {s === "all" ? "All agents" : titleCase(s)}
            <span className={`rounded px-1 font-mono text-[10px] ${status === s ? "bg-brand/25 text-lavender" : "bg-elevated text-muted"}`}>{counts[s] ?? 0}</span>
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState title="No agents in this state" description="Try another status filter to review the agent inventory." />
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          {filtered.map((agent) => (
            <article key={agent.id} className="panel-sheen flex flex-col rounded-xl border border-line bg-surface p-5 card-shadow transition-[border-color,box-shadow] hover:border-brand/30 hover:shadow-glow">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand/15 text-lavender ring-1 ring-inset ring-brand/25">
                    <Bot className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-sm font-semibold tracking-tight text-ink">{agent.name}</h2>
                    <p className="mt-0.5 text-xs text-muted">{agent.model} · Owner {agent.owner}</p>
                  </div>
                </div>
                <Badge tone={AGENT_STATUS_TONE[agent.status]}>{titleCase(agent.status)}</Badge>
              </div>

              <p className="mt-3 text-sm leading-relaxed text-muted">{agent.purpose}</p>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {agent.capabilities.map((c) => (
                  <Badge key={c} tone="outline">{c}</Badge>
                ))}
              </div>

              <dl className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <div className="rounded-lg border border-line bg-surface-2 p-2.5">
                  <dt className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-faint">
                    <Cpu className="h-3 w-3" aria-hidden="true" /> Runs 7d
                  </dt>
                  <dd className="mt-1 font-mono text-base font-semibold text-ink">{formatNumber(agent.metrics.runs7d)}</dd>
                </div>
                <div className="rounded-lg border border-line bg-surface-2 p-2.5">
                  <dt className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-faint">
                    <Gauge className="h-3 w-3" aria-hidden="true" /> Success
                  </dt>
                  <dd className={`mt-1 font-mono text-base font-semibold ${agent.metrics.successRate >= 95 ? "text-ink" : "text-warn"}`}>
                    {agent.metrics.successRate.toFixed(1)}%
                  </dd>
                </div>
                <div className="rounded-lg border border-line bg-surface-2 p-2.5">
                  <dt className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-faint">
                    <Timer className="h-3 w-3" aria-hidden="true" /> Avg latency
                  </dt>
                  <dd className="mt-1 font-mono text-base font-semibold text-ink">{formatDuration(agent.metrics.avgLatencyMs)}</dd>
                </div>
                <div className="rounded-lg border border-line bg-surface-2 p-2.5">
                  <dt className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-faint">
                    <Wallet className="h-3 w-3" aria-hidden="true" /> Cost 7d
                  </dt>
                  <dd className="mt-1 font-mono text-xs font-semibold text-ink">
                    {agent.metrics.costInr7d === null ? <span className="font-sans text-faint">Not reported</span> : formatNumber(agent.metrics.costInr7d)}
                  </dd>
                </div>
              </dl>

              <div className="mt-4 border-t border-line pt-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-faint">Recent runs</p>
                  <p className="font-mono text-[11px] text-faint">
                    Last run: {agent.lastRunAt ? formatDateTime(agent.lastRunAt) : "Never"}
                  </p>
                </div>
                <ul className="mt-2 flex flex-wrap gap-1" aria-label={`Recent runs for ${agent.name}`}>
                  {agent.runs.length === 0 ? (
                    <li className="text-xs text-muted">No runs reported.</li>
                  ) : (
                    agent.runs.map((run) => (
                      <li
                        key={run.id}
                        title={`${run.status} · ${formatDuration(run.durationMs)} · ${formatDateTime(run.startedAt)}`}
                        className={`h-5 w-7 rounded-sm ${
                          run.status === "success" ? "bg-success" : run.status === "failed" ? "bg-danger" : "bg-line-strong"
                        }`}
                      >
                        <span className="sr-only">
                          {run.status} run at {formatDateTime(run.startedAt)} taking {formatDuration(run.durationMs)}
                        </span>
                      </li>
                    ))
                  )}
                </ul>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
