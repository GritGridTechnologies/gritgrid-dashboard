"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Ban, CheckCircle2, CircleDot, Clock3, Loader2, RotateCcw, SkipForward, XCircle } from "lucide-react";
import type { WorkflowRun, WorkflowStepStatus } from "@/lib/domain/types";
import { runWorkflowAction } from "@/lib/actions/orchestration";
import { RUN_STATUS_TONE, STEP_STATUS_TONE } from "@/lib/ui/tones";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/overlay";
import { EmptyState, PermissionDenied } from "@/components/ui/states";
import { ActionFeedback } from "@/components/actions/action-feedback";
import { formatDateTime, formatDuration, formatTime, titleCase } from "@/lib/utils";

const STEP_ICONS: Record<WorkflowStepStatus, typeof CheckCircle2> = {
  success: CheckCircle2,
  failed: XCircle,
  running: Loader2,
  pending: CircleDot,
  skipped: SkipForward,
  retrying: RotateCcw,
};

export function OrchestrationView({
  runs,
  initialRunId,
  canOperate,
  permissionMessage,
}: {
  runs: WorkflowRun[];
  initialRunId: string | null;
  canOperate: boolean;
  permissionMessage: string;
}) {
  const router = useRouter();
  const [selectedId, setSelectedId] = useState<string | null>(
    initialRunId && runs.some((r) => r.id === initialRunId) ? initialRunId : runs[0]?.id ?? null,
  );
  const [pendingAction, setPendingAction] = useState<{ run: WorkflowRun; action: "retry" | "cancel" } | null>(null);
  const [state, formAction] = useActionState(runWorkflowAction, null);
  const [isPending, startTransition] = useTransition();

  const selected = runs.find((r) => r.id === selectedId) ?? null;

  useEffect(() => {
    if (state?.ok) router.refresh();
  }, [state, router]);

  const confirmAction = () => {
    if (!pendingAction) return;
    const fd = new FormData();
    fd.set("runId", pendingAction.run.id);
    fd.set("action", pendingAction.action);
    fd.set("confirmed", "true");
    startTransition(() => {
      formAction(fd);
    });
    setPendingAction(null);
  };

  if (runs.length === 0) {
    return <EmptyState title="No workflow runs" description="Techie orchestration has not reported any runs for this window." />;
  }

  return (
    <div className="space-y-4">
      {!canOperate ? (
        <PermissionDenied
          title="Workflow controls are locked"
          description={`${permissionMessage} You can still inspect runs, steps, retries and errors.`}
        />
      ) : null}

      <ActionFeedback result={state} />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
        <section aria-label="Workflow runs" className="overflow-hidden rounded-xl border border-line bg-surface card-shadow">
          <header className="flex items-center justify-between border-b border-line px-4 py-3">
            <h2 className="text-sm font-semibold text-ink">Runs</h2>
            <Badge tone="neutral">{runs.length}</Badge>
          </header>
          <ul className="scroll-thin max-h-[640px] divide-y divide-line overflow-y-auto">
            {runs.map((run) => (
              <li key={run.id}>
                <button
                  type="button"
                  onClick={() => setSelectedId(run.id)}
                  aria-current={run.id === selectedId ? "true" : undefined}
                  className={`w-full px-4 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-lavender ${
                    run.id === selectedId ? "bg-brand/15 shadow-[inset_3px_0_0_var(--color-brand)]" : "hover:bg-elevated/50"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold text-ink">{run.workflowName}</span>
                      <span className="mt-0.5 block font-mono text-[11px] text-faint">{run.id} · {run.queue}</span>
                    </span>
                    <Badge tone={RUN_STATUS_TONE[run.status]}>{titleCase(run.status)}</Badge>
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted">
                    <span className="inline-flex items-center gap-1">
                      <Clock3 className="h-3 w-3" aria-hidden="true" />
                      {formatTime(run.startedAt)} IST
                    </span>
                    <span>{run.durationMs !== null ? formatDuration(run.durationMs) : "In progress"}</span>
                    <span>{run.attempts} attempt{run.attempts === 1 ? "" : "s"}</span>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section aria-label="Run detail" className="rounded-xl border border-line bg-surface card-shadow">
          {selected ? (
            <>
              <header className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-5 py-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-semibold tracking-tight text-ink">{selected.workflowName}</h2>
                    <Badge tone={RUN_STATUS_TONE[selected.status]}>{titleCase(selected.status)}</Badge>
                  </div>
                  <p className="mt-1 font-mono text-xs text-faint">
                    {selected.id} · triggered by {selected.trigger}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {selected.status === "failed" || selected.status === "cancelled" || selected.status === "retrying" ? (
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={!canOperate || isPending}
                      onClick={() => setPendingAction({ run: selected, action: "retry" })}
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      Retry run
                    </Button>
                  ) : null}
                  {selected.status === "running" || selected.status === "queued" || selected.status === "retrying" ? (
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={!canOperate || isPending}
                      onClick={() => setPendingAction({ run: selected, action: "cancel" })}
                    >
                      <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                      Cancel run
                    </Button>
                  ) : null}
                </div>
              </header>

              <div className="space-y-5 px-5 py-4">
                <dl className="grid gap-3 text-sm sm:grid-cols-4">
                  <div className="rounded-lg border border-line bg-surface-2 p-3">
                    <dt className="text-[11px] font-semibold uppercase tracking-wide text-faint">Queue</dt>
                    <dd className="mt-1 font-mono text-xs text-ink">{selected.queue}</dd>
                  </div>
                  <div className="rounded-lg border border-line bg-surface-2 p-3">
                    <dt className="text-[11px] font-semibold uppercase tracking-wide text-faint">Attempts</dt>
                    <dd className="mt-1 font-mono text-xs text-ink">{selected.attempts}</dd>
                  </div>
                  <div className="rounded-lg border border-line bg-surface-2 p-3">
                    <dt className="text-[11px] font-semibold uppercase tracking-wide text-faint">Duration</dt>
                    <dd className="mt-1 font-mono text-xs text-ink">{selected.durationMs !== null ? formatDuration(selected.durationMs) : "—"}</dd>
                  </div>
                  <div className="rounded-lg border border-line bg-surface-2 p-3">
                    <dt className="text-[11px] font-semibold uppercase tracking-wide text-faint">Started</dt>
                    <dd className="mt-1 font-mono text-[11px] text-ink">{formatDateTime(selected.startedAt)}</dd>
                  </div>
                </dl>

                {selected.error ? (
                  <div role="alert" className="flex items-start gap-2.5 rounded-lg border border-danger/25 bg-danger-soft/60 px-3.5 py-3">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-danger" aria-hidden="true" />
                    <div>
                      <p className="text-sm font-semibold text-ink">Run error</p>
                      <p className="mt-0.5 text-sm leading-relaxed text-muted">{selected.error}</p>
                    </div>
                  </div>
                ) : null}

                <div>
                  <h3 className="mb-3 text-sm font-semibold text-ink">Step timeline</h3>
                  {selected.steps.length === 0 ? (
                    <p className="rounded-lg border border-dashed border-line-strong px-4 py-6 text-center text-sm text-muted">
                      No step detail has been reported for this run.
                    </p>
                  ) : (
                    <ol className="relative space-y-2 border-l border-line pl-5">
                      {selected.steps.map((step, i) => {
                        const Icon = STEP_ICONS[step.status];
                        const iconColor =
                          step.status === "success"
                            ? "text-success"
                            : step.status === "failed"
                              ? "text-danger"
                              : step.status === "retrying"
                                ? "text-warn"
                                : step.status === "running"
                                  ? "text-progress"
                                  : "text-faint";
                        return (
                          <li key={step.id} className="relative rounded-lg border border-line bg-surface px-3.5 py-3">
                            <span className="absolute -left-[1.78rem] top-4 flex h-4 w-4 items-center justify-center rounded-full bg-surface">
                              <Icon className={`h-4 w-4 ${iconColor} ${step.status === "running" ? "animate-spin" : ""}`} aria-hidden="true" />
                            </span>
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="text-sm font-medium text-ink">
                                <span className="mr-1.5 font-mono text-[11px] text-faint">{i + 1}.</span>
                                {step.name}
                              </p>
                              <div className="flex flex-wrap items-center gap-1.5">
                                <Badge tone={STEP_STATUS_TONE[step.status]}>{titleCase(step.status)}</Badge>
                                {step.attempt > 1 ? <Badge tone="outline">attempt {step.attempt}</Badge> : null}
                                <span className="font-mono text-[11px] text-faint">{step.durationMs !== null ? formatDuration(step.durationMs) : "—"}</span>
                              </div>
                            </div>
                            {step.startedAt ? (
                              <p className="mt-1 font-mono text-[11px] text-faint">Started {formatTime(step.startedAt)} IST</p>
                            ) : null}
                            {step.error ? (
                              <p className="mt-1.5 rounded-md bg-danger-soft/70 px-2.5 py-1.5 text-xs leading-relaxed text-danger">{step.error}</p>
                            ) : null}
                          </li>
                        );
                      })}
                    </ol>
                  )}
                </div>
              </div>
            </>
          ) : (
            <p className="p-8 text-center text-sm text-muted">Select a run to inspect its steps.</p>
          )}
        </section>
      </div>

      <ConfirmDialog
        open={pendingAction !== null}
        onClose={() => setPendingAction(null)}
        onConfirm={confirmAction}
        title={pendingAction?.action === "retry" ? "Retry this workflow run?" : "Cancel this workflow run?"}
        description={
          pendingAction
            ? pendingAction.action === "retry"
              ? `A new attempt will be queued for "${pendingAction.run.workflowName}" (${pendingAction.run.id}) on queue ${pendingAction.run.queue}. The backend performs the retry and the request is written to the audit trail.`
              : `The backend will attempt to stop "${pendingAction.run.workflowName}" (${pendingAction.run.id}). Steps already completed are not rolled back. The request is written to the audit trail.`
            : undefined
        }
        confirmLabel={pendingAction?.action === "retry" ? "Retry run" : "Cancel run"}
        tone={pendingAction?.action === "cancel" ? "danger" : "primary"}
        pending={isPending}
      >
        <p className="rounded-lg border border-line bg-surface-2 px-3.5 py-2.5 text-xs leading-relaxed text-muted">
          This control calls the authenticated backend endpoint{" "}
          <span className="font-mono text-ink">POST /api/orchestration/runs/&#123;id&#125;/{pendingAction?.action ?? "action"}</span>.
          If the endpoint is not available yet, the request is refused and recorded as blocked.
        </p>
      </ConfirmDialog>
    </div>
  );
}
