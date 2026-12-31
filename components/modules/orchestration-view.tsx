"use client";

import { useMemo, useState } from "react";
import { ChevronRight, ListTree, Play, Radio, RefreshCw, Workflow } from "lucide-react";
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
import { DataTable, FilterBar, SearchInput, SelectFilter, Td, Th, Tr } from "@/components/ui/data";
import { Drawer } from "@/components/ui/overlays";
import { EmptyState, StateView } from "@/components/ui/states";
import { can, guardAction, type Principal } from "@/lib/auth/permissions";
import type { QueueSummary, RunStatus, Workflow as WorkflowModel, WorkflowRun } from "@/lib/data/types";
import { runStatusTone, stepStatusTone, workflowStatusTone } from "@/lib/ui/tones";
import { cn, formatDateTime, formatDuration, titleCase } from "@/lib/utils";

const TRIGGER_LABEL: Record<WorkflowModel["triggerType"], string> = {
  schedule: "Schedule",
  webhook: "Webhook",
  event: "Event",
  manual: "Manual",
};

function stepProgress(run: WorkflowRun): { done: number; total: number } {
  const total = run.steps.length;
  const done = run.steps.filter((step) => step.status === "success" || step.status === "skipped").length;
  return { done, total };
}

export function OrchestrationView({
  principal,
  workflows,
  runs,
  queues,
}: {
  principal: Principal | null;
  workflows: WorkflowModel[];
  runs: WorkflowRun[];
  queues: QueueSummary[];
}) {
  const [runQuery, setRunQuery] = useState("");
  const [runStatusFilter, setRunStatusFilter] = useState("all");
  const [workflowFilter, setWorkflowFilter] = useState("all");
  const [selectedRunId, setSelectedRunId] = useState<string | null>(null);

  const workflowName = (workflowId: string) => workflows.find((workflow) => workflow.id === workflowId)?.name ?? workflowId;
  const guard = guardAction(principal, "orchestration.control", { apiBacked: false });
  const forbidden = principal !== null && !can(principal, "preview.read");
  const status = forbidden ? "forbidden" : workflows.length === 0 && runs.length === 0 ? "empty" : "ready";

  const sortedRuns = useMemo(() => [...runs].sort((a, b) => b.startedAt.localeCompare(a.startedAt)), [runs]);
  const filteredRuns = useMemo(() => {
    const needle = runQuery.trim().toLowerCase();
    return sortedRuns.filter((run) => {
      if (runStatusFilter !== "all" && run.status !== runStatusFilter) return false;
      if (workflowFilter !== "all" && run.workflowId !== workflowFilter) return false;
      if (needle && !`${run.id} ${workflowName(run.workflowId)} ${run.triggerLabel}`.toLowerCase().includes(needle)) {
        return false;
      }
      return true;
    });
  }, [sortedRuns, runQuery, runStatusFilter, workflowFilter, workflowName]);

  const selectedRun = selectedRunId ? (runs.find((run) => run.id === selectedRunId) ?? null) : null;

  const activeWorkflows = workflows.filter((workflow) => workflow.status === "active").length;
  const inFlight = runs.filter((run) => run.status === "running" || run.status === "queued").length;
  const waitingApproval = runs.filter((run) => run.status === "waiting_approval").length;
  const failed = runs.filter((run) => run.status === "failed").length;

  const triggerTypes = (["schedule", "webhook", "event", "manual"] as const).map((type) => ({
    type,
    count: workflows.filter((workflow) => workflow.triggerType === type).length,
  }));

  const runFiltersActive = runQuery.trim() !== "" || runStatusFilter !== "all" || workflowFilter !== "all";
  const resetRunFilters = () => {
    setRunQuery("");
    setRunStatusFilter("all");
    setWorkflowFilter("all");
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Console / Orchestration"
        title="Techie orchestration console"
        description="Workflows, runs, steps, queues, triggers and approval gates for the Techie automation layer. Run controls are disabled until an orchestration API is connected."
        meta={
          <>
            <PreviewBadge />
            <span className="text-xs text-muted">
              {workflows.length} sample workflows · {runs.length} sample runs
            </span>
          </>
        }
        actions={
          <Button
            variant="primary"
            lockReason={guard.reason ?? undefined}
            icon={<Play aria-hidden="true" className="h-4 w-4" />}
          >
            Trigger workflow
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Active workflows" value={String(activeWorkflows)} hint={`${workflows.length} configured in preview`} tone="success" />
        <StatCard label="Runs in flight" value={String(inFlight)} hint="Running or queued" tone="info" />
        <StatCard label="Waiting approval" value={String(waitingApproval)} hint="Held at an approval gate" tone="warning" />
        <StatCard label="Failed runs" value={String(failed)} hint="Retry available once connected" tone="danger" />
      </div>

      <StateView
        status={status}
        forbiddenDescription="Your role does not grant access to orchestration."
        emptyTitle="No orchestration data"
        emptyDescription="Workflows and runs appear here once the orchestration API is connected."
      >
        {/* Workflows */}
        <Card>
          <CardHeader
            title="Workflows"
            description="Techie workflows with trigger, queue membership and approval gate configuration."
            action={<Badge tone="neutral">{workflows.length}</Badge>}
          />
          <div className="mt-3">
            <Callout tone="warning" title="Controls are locked">
              {guard.detail ?? "Pausing, resuming and triggering workflows require an authenticated operator and an orchestration API."}{" "}
              Dangerous run controls require preview, confirmation and audit logging before they are enabled.
            </Callout>
          </div>
          <ul className="mt-4 divide-y divide-border/70">
            {workflows.map((workflow) => (
              <li key={workflow.id} className="flex flex-col gap-3 px-4 py-4 sm:px-5 xl:flex-row xl:items-center xl:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[11px] text-faint">{workflow.id}</span>
                    <h3 className="text-sm font-semibold text-foreground">{workflow.name}</h3>
                    <Badge tone={workflowStatusTone(workflow.status)} dot>
                      {titleCase(workflow.status)}
                    </Badge>
                    {workflow.approvalGate ? <Badge tone="primary">Approval gate</Badge> : null}
                  </div>
                  <p className="mt-1 max-w-2xl text-xs leading-relaxed text-muted">{workflow.description}</p>
                  <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-faint">
                    <span className="inline-flex items-center gap-1">
                      <Radio aria-hidden="true" className="h-3 w-3" />
                      {TRIGGER_LABEL[workflow.triggerType]} · {workflow.triggerDetail}
                    </span>
                    <span className="font-mono">queue: {workflow.queue}</span>
                    <span className="font-mono">
                      last run: {workflow.lastRunAt ? formatDateTime(workflow.lastRunAt) : "never"}
                    </span>
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap items-start gap-2">
                  <Button size="sm" variant="secondary" lockReason={guard.reason ?? undefined} lockCaption="sr-only">
                    {workflow.status === "paused" ? "Resume" : "Pause"}
                  </Button>
                  <Button size="sm" variant="secondary" lockReason={guard.reason ?? undefined} lockCaption="sr-only">
                    Trigger now
                  </Button>
                </div>
              </li>
            ))}
          </ul>
          <PreviewFootnote />
        </Card>

        {/* Runs */}
        <Card className="mt-4">
          <CardHeader
            title="Workflow runs"
            description="Every run with status, trigger, duration, attempts and step progress."
            action={<Badge tone="neutral">{filteredRuns.length} of {runs.length}</Badge>}
          />
          <div className="mt-3" />
          <FilterBar onReset={resetRunFilters} showReset={runFiltersActive}>
            <SearchInput value={runQuery} onChange={setRunQuery} label="Search runs" placeholder="Search run, workflow or trigger" />
            <SelectFilter
              label="Filter by run status"
              allLabel="All run statuses"
              value={runStatusFilter}
              onChange={setRunStatusFilter}
              options={(["running", "queued", "succeeded", "failed", "waiting_approval", "cancelled"] as RunStatus[]).map((value) => ({
                value,
                label: titleCase(value),
              }))}
            />
            <SelectFilter
              label="Filter by workflow"
              allLabel="All workflows"
              value={workflowFilter}
              onChange={setWorkflowFilter}
              options={workflows.map((workflow) => ({ value: workflow.id, label: workflow.name }))}
            />
          </FilterBar>

          {filteredRuns.length === 0 ? (
            <div className="p-4 sm:p-5">
              <EmptyState
                title="No runs match these filters"
                description="Try another status or workflow, or reset the filters."
                icon={<ListTree aria-hidden="true" className="h-5 w-5" />}
              />
            </div>
          ) : (
            <DataTable caption="Workflow runs" minWidth={980}>
              <thead>
                <tr>
                  <Th>Run</Th>
                  <Th>Workflow</Th>
                  <Th>Status</Th>
                  <Th>Trigger</Th>
                  <Th>Started</Th>
                  <Th>Duration</Th>
                  <Th>Attempts</Th>
                  <Th>Steps</Th>
                  <Th align="right">
                    <span className="sr-only">Open</span>
                  </Th>
                </tr>
              </thead>
              <tbody>
                {filteredRuns.map((run) => {
                  const progress = stepProgress(run);
                  return (
                    <Tr key={run.id}>
                      <Td className="font-mono text-xs text-foreground">{run.id}</Td>
                      <Td className="max-w-[200px] truncate">{workflowName(run.workflowId)}</Td>
                      <Td>
                        <Badge tone={runStatusTone(run.status)} dot>
                          {titleCase(run.status)}
                        </Badge>
                      </Td>
                      <Td className="max-w-[200px] truncate text-muted">{run.triggerLabel}</Td>
                      <Td className="whitespace-nowrap font-mono text-xs text-muted">{formatDateTime(run.startedAt)}</Td>
                      <Td className="whitespace-nowrap font-mono text-xs text-muted">{formatDuration(run.durationMs)}</Td>
                      <Td className="font-mono text-xs text-muted">{run.attempts}</Td>
                      <Td className="whitespace-nowrap font-mono text-xs text-muted">
                        {progress.done}/{progress.total}
                      </Td>
                      <Td align="right">
                        <button
                          type="button"
                          onClick={() => setSelectedRunId(run.id)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border-strong bg-surface-2 text-muted transition-colors hover:bg-surface-3 hover:text-foreground"
                          aria-label={`Open run ${run.id}`}
                        >
                          <ChevronRight aria-hidden="true" className="h-4 w-4" />
                        </button>
                      </Td>
                    </Tr>
                  );
                })}
              </tbody>
            </DataTable>
          )}
          <PreviewFootnote />
        </Card>

        {/* Queues + triggers */}
        <div className="mt-4 grid gap-4 xl:grid-cols-12">
          <Card className="xl:col-span-7">
            <CardHeader
              title="Queues"
              description="Queue depth, in-flight work, recent failures and paused state (preview telemetry)."
              action={<Badge tone="neutral">{queues.length}</Badge>}
            />
            <div className="mt-4 grid gap-3 px-4 sm:grid-cols-2 sm:px-5">
              {queues.map((queue) => (
                <div key={queue.id} className="rounded-lg border border-border bg-surface-2 p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 font-mono text-xs text-foreground">
                      <Workflow aria-hidden="true" className="h-3.5 w-3.5 text-faint" />
                      {queue.name}
                    </span>
                    <Badge tone={queue.paused ? "warning" : "success"} dot>
                      {queue.paused ? "Paused" : "Active"}
                    </Badge>
                  </div>
                  <dl className="mt-3 grid grid-cols-4 gap-2 text-center">
                    {[
                      { label: "Depth", value: queue.depth },
                      { label: "In flight", value: queue.inFlight },
                      { label: "Failed 24h", value: queue.failed24h },
                      { label: "Consumers", value: queue.consumers },
                    ].map((stat) => (
                      <div key={stat.label}>
                        <dt className="text-[10px] uppercase tracking-wide text-faint">{stat.label}</dt>
                        <dd className="mt-0.5 font-mono text-base text-foreground">{stat.value}</dd>
                      </div>
                    ))}
                  </dl>
                  <div className="mt-3">
                    <Button size="sm" variant="secondary" lockReason={guard.reason ?? undefined} lockCaption="sr-only">
                      {queue.paused ? "Resume queue" : "Pause queue"}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-4">
              <PreviewFootnote>Preview data — queue figures are samples, not live telemetry.</PreviewFootnote>
            </div>
          </Card>

          <Card className="xl:col-span-5">
            <CardHeader title="Triggers" description="How workflows start (preview configuration)." />
            <div className="mt-4 space-y-4 px-4 sm:px-5">
              <ul className="grid grid-cols-2 gap-2">
                {triggerTypes.map((entry) => (
                  <li key={entry.type} className="flex items-center justify-between rounded-lg border border-border bg-surface-2 px-3 py-2">
                    <span className="flex items-center gap-2 text-xs text-muted">
                      <Radio aria-hidden="true" className="h-3.5 w-3.5 text-faint" />
                      {TRIGGER_LABEL[entry.type]}
                    </span>
                    <span className="font-mono text-sm text-foreground">{entry.count}</span>
                  </li>
                ))}
              </ul>
              <ul className="divide-y divide-border/70 rounded-lg border border-border">
                {workflows.map((workflow) => (
                  <li key={workflow.id} className="flex items-center justify-between gap-3 px-3 py-2.5">
                    <span className="min-w-0 truncate text-xs text-foreground">{workflow.name}</span>
                    <span className="shrink-0 font-mono text-[11px] text-muted">
                      {TRIGGER_LABEL[workflow.triggerType]} · {workflow.triggerDetail}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="mt-4">
              <PreviewFootnote>Preview data — trigger configuration is a sample.</PreviewFootnote>
            </div>
          </Card>
        </div>
      </StateView>

      <Drawer
        open={Boolean(selectedRun)}
        onClose={() => setSelectedRunId(null)}
        eyebrow={selectedRun ? `Workflow run · ${selectedRun.id}` : "Workflow run"}
        title={selectedRun ? workflowName(selectedRun.workflowId) : ""}
        subtitle={selectedRun ? `${selectedRun.triggerLabel} · started ${formatDateTime(selectedRun.startedAt)}` : undefined}
        size="lg"
        footer={
          selectedRun ? (
            <div className="flex flex-wrap items-start gap-3">
              <Button
                variant="primary"
                lockReason={guard.reason ?? undefined}
                icon={<RefreshCw aria-hidden="true" className="h-3.5 w-3.5" />}
              >
                Retry from failed step
              </Button>
              <Button variant="danger" lockReason={guard.reason ?? undefined}>
                Cancel run
              </Button>
            </div>
          ) : null
        }
      >
        {selectedRun ? (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={runStatusTone(selectedRun.status)} dot>
                {titleCase(selectedRun.status)}
              </Badge>
              <span className="font-mono text-[11px] text-faint">{selectedRun.id}</span>
              {selectedRun.currentStepName ? (
                <Badge tone="info">Current step: {selectedRun.currentStepName}</Badge>
              ) : null}
            </div>

            <section aria-label="Run details">
              <DetailList
                items={[
                  { label: "Workflow", value: workflowName(selectedRun.workflowId) },
                  { label: "Trigger", value: selectedRun.triggerLabel },
                  { label: "Started", value: formatDateTime(selectedRun.startedAt) },
                  { label: "Finished", value: selectedRun.finishedAt ? formatDateTime(selectedRun.finishedAt) : "Not finished" },
                  { label: "Duration", value: formatDuration(selectedRun.durationMs) },
                  { label: "Attempts", value: String(selectedRun.attempts) },
                ]}
              />
            </section>

            <section aria-label="Run steps">
              <div className="mb-2 flex items-center justify-between">
                <p className="eyebrow">Steps</p>
                <Badge tone="neutral">{selectedRun.steps.length}</Badge>
              </div>
              <ol className="space-y-2">
                {selectedRun.steps.map((step, index) => (
                  <li key={step.id} className="rounded-lg border border-border bg-surface-2 p-3.5">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex min-w-0 items-start gap-2.5">
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-border-strong bg-surface-3 font-mono text-[10px] text-muted">
                          {index + 1}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-foreground">{step.name}</p>
                          <p className="mt-0.5 text-[11px] text-faint">
                            {step.agentName ? `${step.agentName}` : "System step"}
                            {step.durationMs != null ? ` · ${formatDuration(step.durationMs)}` : ""}
                            {step.attempt > 0 ? ` · attempt ${step.attempt}` : ""}
                          </p>
                        </div>
                      </div>
                      <Badge tone={stepStatusTone(step.status)} dot>
                        {titleCase(step.status)}
                      </Badge>
                    </div>
                    {step.outputSummary ? (
                      <p className="mt-2 rounded-md border border-border bg-surface px-2.5 py-1.5 text-xs text-muted">
                        {step.outputSummary}
                      </p>
                    ) : null}
                    {step.note ? (
                      <p
                        className={cn(
                          "mt-2 text-xs leading-relaxed",
                          step.status === "failed" || step.status === "waiting_approval" ? "text-warning" : "text-muted",
                        )}
                      >
                        {step.note}
                      </p>
                    ) : null}
                  </li>
                ))}
              </ol>
            </section>

            <Callout tone="warning" title="Run controls are locked">
              {guard.detail ?? "Retrying or cancelling a run requires an authenticated operator and an orchestration API."}
            </Callout>

            <PreviewFootnote>Preview data — this run and its steps are sample records.</PreviewFootnote>
          </>
        ) : null}
      </Drawer>
    </div>
  );
}
