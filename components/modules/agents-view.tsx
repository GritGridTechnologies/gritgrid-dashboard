"use client";

import { useMemo, useState } from "react";
import { Bot, Cpu, Power, Wrench } from "lucide-react";
import {
  Badge,
  Button,
  Callout,
  Card,
  CardHeader,
  DetailList,
  PageHeader,
  PreviewBadge,
  PreviewFootnote,
  StatCard,
} from "@/components/ui/primitives";
import { FilterBar, SearchInput, SelectFilter } from "@/components/ui/data";
import { Drawer } from "@/components/ui/overlays";
import { EmptyState, StateView } from "@/components/ui/states";
import { can, guardAction, type Principal } from "@/lib/auth/permissions";
import type { Agent, AgentTool } from "@/lib/data/types";
import { agentStatusTone, runStatusTone } from "@/lib/ui/tones";
import { formatDateTime, titleCase } from "@/lib/utils";

const TOOL_ACCESS_TONE: Record<AgentTool["access"], "success" | "warning" | "primary"> = {
  read: "success",
  write: "warning",
  approval_required: "primary",
};

const TOOL_ACCESS_LABEL: Record<AgentTool["access"], string> = {
  read: "Read",
  write: "Write",
  approval_required: "Approval required",
};

export function AgentsView({
  principal,
  agents,
  workflows,
}: {
  principal: Principal | null;
  agents: Agent[];
  workflows: { id: string; name: string }[];
}) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [enabledFilter, setEnabledFilter] = useState("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const workflowName = (workflowId: string) => workflows.find((workflow) => workflow.id === workflowId)?.name ?? workflowId;

  const filtersActive = query.trim() !== "" || statusFilter !== "all" || enabledFilter !== "all";
  const resetFilters = () => {
    setQuery("");
    setStatusFilter("all");
    setEnabledFilter("all");
  };

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return agents.filter((agent) => {
      if (statusFilter !== "all" && agent.status !== statusFilter) return false;
      if (enabledFilter === "enabled" && !agent.enabled) return false;
      if (enabledFilter === "disabled" && agent.enabled) return false;
      if (
        needle &&
        !`${agent.name} ${agent.role} ${agent.purpose} ${agent.capabilities.join(" ")} ${agent.tools.map((tool) => tool.name).join(" ")}`
          .toLowerCase()
          .includes(needle)
      ) {
        return false;
      }
      return true;
    });
  }, [agents, query, statusFilter, enabledFilter]);

  const selected = selectedId ? (agents.find((agent) => agent.id === selectedId) ?? null) : null;
  const guard = guardAction(principal, "agents.configure", { apiBacked: false });
  const forbidden = principal !== null && !can(principal, "preview.read");
  const status = forbidden ? "forbidden" : agents.length === 0 ? "empty" : "ready";

  const online = agents.filter((agent) => agent.status === "online").length;
  const trouble = agents.filter((agent) => agent.status === "degraded" || agent.status === "offline").length;
  const disabled = agents.filter((agent) => !agent.enabled).length;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Console / AI Agents"
        title="AI agent directory"
        description="Directory of Techie agents with purpose, health, capabilities, tools, linked workflows and recent runs. Enable/disable and configuration controls are disabled until an agent management API is connected."
        meta={
          <>
            <PreviewBadge />
            <span className="text-xs text-muted">{agents.length} sample agents</span>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Online" value={String(online)} hint="Reporting a healthy heartbeat" tone="success" />
        <StatCard label="Degraded or offline" value={String(trouble)} hint="Needs operator attention" tone="danger" />
        <StatCard label="Disabled" value={String(disabled)} hint="Excluded from workflow runs" tone="neutral" />
        <StatCard label="Approval-gated tools" value={String(agents.reduce((sum, agent) => sum + agent.tools.filter((tool) => tool.access === "approval_required").length, 0))} hint="Require human approval" tone="primary" />
      </div>

      <StateView
        status={status}
        forbiddenDescription="Your role does not grant access to the agent directory."
        emptyTitle="No agents registered"
        emptyDescription="Agents appear here once an agent management API is connected."
      >
        <Card>
          <FilterBar onReset={resetFilters} showReset={filtersActive}>
            <SearchInput value={query} onChange={setQuery} label="Search agents" placeholder="Search name, role, tool or capability" />
            <SelectFilter
              label="Filter by agent health"
              allLabel="All health states"
              value={statusFilter}
              onChange={setStatusFilter}
              options={["online", "idle", "degraded", "offline", "disabled"].map((value) => ({ value, label: titleCase(value) }))}
            />
            <SelectFilter
              label="Filter by enabled state"
              allLabel="Enabled and disabled"
              value={enabledFilter}
              onChange={setEnabledFilter}
              options={[
                { value: "enabled", label: "Enabled" },
                { value: "disabled", label: "Disabled" },
              ]}
            />
          </FilterBar>

          {filtered.length === 0 ? (
            <div className="p-4 sm:p-5">
              <EmptyState
                title="No agents match these filters"
                description="Try a different health state or search term, or reset the filters."
                icon={<Bot aria-hidden="true" className="h-5 w-5" />}
              />
            </div>
          ) : (
            <div className="grid gap-4 p-4 sm:p-5 md:grid-cols-2 xl:grid-cols-3">
              {filtered.map((agent) => (
                <Card key={agent.id} as="article" className="flex flex-col bg-surface-2/40">
                  <div className="flex items-start justify-between gap-3 px-4 pt-4">
                    <span className="flex min-w-0 items-center gap-2.5">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border-strong bg-surface-3 text-primary">
                        <Bot aria-hidden="true" className="h-4 w-4" />
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold text-foreground">{agent.name}</span>
                        <span className="block truncate text-[11px] text-faint">{agent.role}</span>
                      </span>
                    </span>
                    <Badge tone={agentStatusTone(agent.status)} dot>
                      {titleCase(agent.status)}
                    </Badge>
                  </div>
                  <div className="flex flex-1 flex-col px-4 pt-3">
                    <p className="text-xs leading-relaxed text-muted">{agent.purpose}</p>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {agent.capabilities.slice(0, 3).map((capability) => (
                        <Badge key={capability} tone="neutral">
                          {capability}
                        </Badge>
                      ))}
                    </div>
                    <dl className="mt-3 space-y-1.5 text-[11px] text-muted">
                      <div className="flex items-center justify-between gap-2">
                        <dt>Tools</dt>
                        <dd className="font-mono text-foreground">{agent.tools.length}</dd>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <dt>Workflows</dt>
                        <dd className="truncate font-mono text-foreground">
                          {agent.workflowIds.length > 0 ? agent.workflowIds.map(workflowName).join(", ") : "None"}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <dt>Heartbeat</dt>
                        <dd className="font-mono text-foreground">{formatDateTime(agent.lastHeartbeatAt)}</dd>
                      </div>
                    </dl>
                  </div>
                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-border px-4 py-3">
                    <Button size="sm" variant="secondary" onClick={() => setSelectedId(agent.id)}>
                      Open agent
                    </Button>
                    {!agent.enabled ? <Badge tone="neutral">Disabled</Badge> : null}
                  </div>
                </Card>
              ))}
            </div>
          )}
          <PreviewFootnote>Preview data — sample agent directory for layout only.</PreviewFootnote>
        </Card>
      </StateView>

      <Drawer
        open={Boolean(selected)}
        onClose={() => setSelectedId(null)}
        eyebrow={selected ? `Agent · ${selected.id}` : "Agent"}
        title={selected ? selected.name : ""}
        subtitle={selected ? `${selected.role} · ${selected.runtimeLabel}` : undefined}
        size="lg"
        footer={
          selected ? (
            <div className="flex flex-wrap items-start gap-3">
              <Button
                variant={selected.enabled ? "danger" : "primary"}
                lockReason={guard.reason ?? undefined}
                icon={<Power aria-hidden="true" className="h-3.5 w-3.5" />}
              >
                {selected.enabled ? "Disable agent" : "Enable agent"}
              </Button>
              <Button variant="secondary" lockReason={guard.reason ?? undefined}>
                Edit configuration
              </Button>
            </div>
          ) : null
        }
      >
        {selected ? (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={agentStatusTone(selected.status)} dot>
                {titleCase(selected.status)}
              </Badge>
              <Badge tone={selected.enabled ? "success" : "neutral"}>{selected.enabled ? "Enabled" : "Disabled"}</Badge>
              <span className="font-mono text-[11px] text-faint">Last heartbeat {formatDateTime(selected.lastHeartbeatAt)}</span>
            </div>

            <Callout tone="neutral" title="Purpose">
              {selected.purpose}
            </Callout>

            <section aria-label="Capabilities and tools">
              <p className="eyebrow mb-2">Capabilities</p>
              <ul className="flex flex-wrap gap-1.5">
                {selected.capabilities.map((capability) => (
                  <li key={capability}>
                    <Badge tone="neutral">{capability}</Badge>
                  </li>
                ))}
              </ul>
              <p className="eyebrow mb-2 mt-4 flex items-center gap-1.5">
                <Wrench aria-hidden="true" className="h-3.5 w-3.5" />
                Tools &amp; permissions
              </p>
              <ul className="space-y-1.5">
                {selected.tools.map((tool) => (
                  <li
                    key={tool.name}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface-2 px-3.5 py-2.5"
                  >
                    <span className="font-mono text-xs text-foreground">{tool.name}</span>
                    <Badge tone={TOOL_ACCESS_TONE[tool.access]}>{TOOL_ACCESS_LABEL[tool.access]}</Badge>
                  </li>
                ))}
              </ul>
            </section>

            <section aria-label="Linked workflows and recent runs">
              <p className="eyebrow mb-3">Runtime &amp; linkage</p>
              <DetailList
                items={[
                  { label: "Runtime profile", value: selected.runtimeLabel },
                  {
                    label: "Linked workflows",
                    value: selected.workflowIds.length > 0 ? selected.workflowIds.map(workflowName).join(", ") : "None",
                  },
                ]}
              />
              <p className="eyebrow mb-2 mt-4 flex items-center gap-1.5">
                <Cpu aria-hidden="true" className="h-3.5 w-3.5" />
                Recent runs
              </p>
              {selected.recentRuns.length === 0 ? (
                <p className="rounded-lg border border-dashed border-border-strong px-3.5 py-4 text-xs text-muted">
                  No recent runs recorded for this agent.
                </p>
              ) : (
                <ul className="space-y-1.5">
                  {selected.recentRuns.map((run) => (
                    <li
                      key={run.runId}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface-2 px-3.5 py-2.5"
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-sm text-foreground">{run.workflowName}</span>
                        <span className="block font-mono text-[11px] text-faint">
                          {run.runId} · {formatDateTime(run.at)}
                        </span>
                      </span>
                      <Badge tone={runStatusTone(run.status)} dot>
                        {titleCase(run.status)}
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <Callout tone="warning" title="Configuration is locked">
              {guard.detail ??
                "Enabling, disabling or reconfiguring an agent requires an authenticated operator with the agents.configure capability and an agent management API. Once connected, changes require confirmation and are audit-logged."}
            </Callout>

            <PreviewFootnote>Preview data — this agent profile is a sample record.</PreviewFootnote>
          </>
        ) : null}
      </Drawer>
    </div>
  );
}
