"use client";

import Link from "next/link";
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  CalendarCheck,
  CheckCircle2,
  CircleAlert,
  Download,
  FolderKanban,
  Inbox,
  ListChecks,
  MessageCircle,
  RefreshCw,
  ShieldCheck,
  Workflow,
  XCircle,
} from "lucide-react";
import {
  Badge,
  Button,
  Callout,
  Card,
  CardHeader,
  LiveBadge,
  PageHeader,
  PreviewBadge,
  PreviewFootnote,
  Progress,
  StatCard,
} from "@/components/ui/primitives";
import { buttonClass } from "@/lib/ui/button";
import type { OverviewData } from "@/lib/data/types";
import type { Principal } from "@/lib/auth/permissions";
import { guardAction } from "@/lib/auth/permissions";
import {
  approvalStatusTone,
  integrationStatusTone,
  inquiryStatusTone,
  projectHealthTone,
  resultTone,
  riskTone,
  taskStatusTone,
} from "@/lib/ui/tones";
import { cn, formatDate, formatDateTime, formatDuration, titleCase } from "@/lib/utils";

const PIPELINE_TONE: Record<string, string> = {
  new: "bg-info",
  contacted: "bg-primary",
  qualified: "bg-accent",
  proposal: "bg-primary",
  won: "bg-success",
  lost: "bg-border-strong",
};

export function OverviewView({ principal, data }: { principal: Principal | null; data: OverviewData }) {
  const { system, attendance, kpis, pipeline, projectHealth, taskLoad, recentActivity, pendingApprovals, integrations } =
    data;
  const backend = system.backend;
  const apiOperational = backend.reachable && backend.health?.api?.toLowerCase() === "healthy";
  const dbOperational = backend.reachable && backend.health?.database?.toLowerCase() === "healthy";
  const backendTone = !backend.configured
    ? "neutral"
    : backend.reachable
      ? apiOperational
        ? "success"
        : "warning"
      : "danger";

  const sendGuard = guardAction(principal, "whatsapp.send", { apiBacked: false });
  const orchestrationGuard = guardAction(principal, "orchestration.control", { apiBacked: false });
  const settingsGuard = guardAction(principal, "settings.manage", { apiBacked: false });

  const attendanceTotal = Math.max(1, attendance.total);
  const attendanceRows = [
    { key: "present", label: "Present", value: attendance.present, tone: "success" as const },
    { key: "late", label: "Late", value: attendance.late, tone: "warning" as const },
    { key: "leave", label: "On leave", value: attendance.leave, tone: "accent" as const },
    { key: "absent", label: "Absent", value: attendance.absent, tone: "danger" as const },
  ];
  const integrationIssues = integrations.filter((integration) => integration.status !== "connected").length;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Console / Overview"
        title="Company overview"
        description="Executive snapshot across people, operations, automation and platform health. System status below is a live server-side check; every other figure is preview data."
        meta={
          <>
            <PreviewBadge />
            <span className="text-xs text-muted">Preview snapshot · {formatDate(data.previewDate)}</span>
          </>
        }
        actions={
          <Button
            variant="primary"
            lockReason="Locked — no authenticated session"
            icon={<Download aria-hidden="true" className="h-4 w-4" />}
          >
            Export snapshot
          </Button>
        }
      />

      {/* Live backend strip */}
      <Card className="rise p-4 sm:p-5" as="section">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 items-start gap-3">
            <span
              className={cn(
                "mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border",
                backendTone === "success" && "border-success/30 bg-success/10 text-success",
                backendTone === "warning" && "border-warning/30 bg-warning/10 text-warning",
                backendTone === "danger" && "border-danger/35 bg-danger/10 text-danger",
                backendTone === "neutral" && "border-border-strong bg-surface-2 text-muted",
              )}
            >
              {backendTone === "success" ? (
                <CheckCircle2 aria-hidden="true" className="h-5 w-5" />
              ) : backendTone === "danger" ? (
                <XCircle aria-hidden="true" className="h-5 w-5" />
              ) : (
                <CircleAlert aria-hidden="true" className="h-5 w-5" />
              )}
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="eyebrow">System status</p>
                <LiveBadge />
                <span className="text-[11px] text-faint">server-side check of backend /health</span>
              </div>
              <p className="mt-1.5 text-sm font-medium text-foreground">
                {!backend.configured
                  ? "Backend base URL is not configured in this environment"
                  : backend.reachable
                    ? `${backend.info?.service ?? "GritGrid backend"} is reachable${backend.info ? ` · v${backend.info.version}` : ""}`
                    : "Backend health check failed"}
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-muted">
                {backend.reachable
                  ? `API: ${backend.health?.api} · Database: ${backend.health?.database} · Checked ${formatDateTime(backend.checkedAt)}`
                  : backend.error ?? "Waiting for configuration."}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {backend.reachable ? (
              <>
                <Badge tone={apiOperational ? "success" : "warning"} dot>
                  API {backend.health?.api ?? "unknown"}
                </Badge>
                <Badge tone={dbOperational ? "success" : "warning"} dot>
                  Database {backend.health?.database ?? "unknown"}
                </Badge>
                <span className="font-mono text-xs text-muted">
                  {formatDuration(backend.latencyMs)} latency
                </span>
              </>
            ) : (
              <Badge tone={backend.configured ? "danger" : "neutral"} dot>
                {backend.configured ? "Unreachable" : "Not configured"}
              </Badge>
            )}
            <Link href="/system-health" className={buttonClass("secondary", "sm")}>
              <RefreshCw aria-hidden="true" className="h-3.5 w-3.5" />
              System health
            </Link>
          </div>
        </div>
      </Card>

      {/* KPI grid */}
      <section aria-label="Executive KPIs" className="rise grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {kpis.map((kpi) => (
          <Link
            key={kpi.id}
            href={kpi.href}
            className="group rounded-xl transition-colors hover:bg-surface-2/40 focus-visible:bg-surface-2/40"
          >
            <div className="pointer-events-none">
              <div className="relative">
                <StatCard label={kpi.label} value={kpi.value} hint={kpi.hint} tone={kpi.tone} />
                <ArrowUpRight
                  aria-hidden="true"
                  className="absolute right-3 top-3 h-3.5 w-3.5 text-faint transition-colors group-hover:text-primary"
                />
                <span className="sr-only">Open {kpi.label}</span>
              </div>
            </div>
          </Link>
        ))}
      </section>

      {/* Main grid */}
      <div className="grid gap-4 xl:grid-cols-12">
        {/* Recent activity */}
        <Card className="rise xl:col-span-7">
          <CardHeader
            title="Recent company activity"
            description="Latest events across connected modules (preview feed)."
            action={
              <Link href="/activity" className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
                View all
                <ArrowRight aria-hidden="true" className="h-3 w-3" />
              </Link>
            }
          />
          <ul className="mt-3 divide-y divide-border/70">
            {recentActivity.map((event) => (
              <li key={event.id} className="flex items-start gap-3 px-4 py-3 sm:px-5">
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-border-strong bg-surface-2 text-faint">
                  <Activity aria-hidden="true" className="h-3.5 w-3.5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-foreground">
                    <span className="font-medium">{event.actorName}</span>{" "}
                    <span className="text-muted">{event.action.toLowerCase()}</span>{" "}
                    <span className="font-medium">{event.targetLabel}</span>
                  </p>
                  <p className="mt-0.5 line-clamp-1 text-xs text-muted">{event.summary}</p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    <Badge tone={resultTone(event.result)}>{titleCase(event.result)}</Badge>
                    <span className="font-mono text-[11px] text-faint">{formatDateTime(event.at)}</span>
                  </div>
                </div>
              </li>
            ))}
          </ul>
          <PreviewFootnote />
        </Card>

        {/* Pending approvals */}
        <Card className="rise xl:col-span-5">
          <CardHeader
            title="Pending approvals"
            description="Requests waiting for a human decision. Decisions are locked until sign-in and an approvals API exist."
            action={
              <Link href="/approvals" className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
                Queue
                <ArrowRight aria-hidden="true" className="h-3 w-3" />
              </Link>
            }
          />
          <ul className="mt-3 divide-y divide-border/70">
            {pendingApprovals.map((approval) => (
              <li key={approval.id} className="px-4 py-3 sm:px-5">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm font-medium leading-snug text-foreground">{approval.title}</p>
                  <Badge tone={riskTone(approval.risk)}>{titleCase(approval.risk)} risk</Badge>
                </div>
                <p className="mt-1 text-xs text-muted">
                  {approval.requesterName} · {formatDateTime(approval.requestedAt)}
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  <Badge tone={approvalStatusTone(approval.status)}>{titleCase(approval.status)}</Badge>
                  <Badge tone="neutral">{approval.type}</Badge>
                </div>
              </li>
            ))}
          </ul>
          <PreviewFootnote />
        </Card>

        {/* Attendance snapshot */}
        <Card className="rise xl:col-span-4">
          <CardHeader
            title="Attendance snapshot"
            description={`Preview records for ${formatDate(attendance.date)}.`}
            action={
              <Link href="/attendance" aria-label="Open attendance" className="text-primary hover:underline">
                <CalendarCheck aria-hidden="true" className="h-4 w-4" />
              </Link>
            }
          />
          <div className="mt-4 space-y-3 px-4 sm:px-5">
            <div className="flex items-baseline justify-between">
              <span className="font-mono text-3xl font-medium text-foreground">
                {Math.round(((attendance.present + attendance.late) / attendanceTotal) * 100)}%
              </span>
              <span className="text-xs text-muted">recorded present or late</span>
            </div>
            {attendanceRows.map((row) => (
              <div key={row.key}>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5 text-muted">
                    <span
                      aria-hidden="true"
                      className={cn(
                        "h-1.5 w-1.5 rounded-full",
                        row.tone === "success" && "bg-success",
                        row.tone === "warning" && "bg-warning",
                        row.tone === "accent" && "bg-accent",
                        row.tone === "danger" && "bg-danger",
                      )}
                    />
                    {row.label}
                  </span>
                  <span className="font-mono text-foreground">{row.value}</span>
                </div>
                <Progress
                  value={(row.value / attendanceTotal) * 100}
                  label={`${row.label}: ${row.value} of ${attendance.total}`}
                  tone={row.tone}
                />
              </div>
            ))}
          </div>
          <div className="mt-4">
            <PreviewFootnote>Preview data — sample attendance records.</PreviewFootnote>
          </div>
        </Card>

        {/* Inquiry pipeline */}
        <Card className="rise xl:col-span-4">
          <CardHeader
            title="Inquiry pipeline"
            description="Preview inquiries grouped by stage."
            action={
              <Link href="/inquiries" aria-label="Open inquiries" className="text-primary hover:underline">
                <Inbox aria-hidden="true" className="h-4 w-4" />
              </Link>
            }
          />
          <div className="mt-4 space-y-2.5 px-4 sm:px-5">
            {pipeline.map((stage) => {
              const max = Math.max(1, ...pipeline.map((entry) => entry.count));
              return (
                <div key={stage.status} className="flex items-center gap-3">
                  <span className="w-20 shrink-0 text-xs text-muted">{titleCase(stage.status)}</span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-3">
                    <div
                      className={cn("h-full rounded-full", PIPELINE_TONE[stage.status])}
                      style={{ width: `${(stage.count / max) * 100}%` }}
                    />
                  </div>
                  <span className="w-6 shrink-0 text-right font-mono text-xs text-foreground">{stage.count}</span>
                  <Badge tone={inquiryStatusTone(stage.status)} className="hidden sm:inline-flex">
                    {titleCase(stage.status)}
                  </Badge>
                </div>
              );
            })}
          </div>
          <div className="mt-4">
            <PreviewFootnote>Preview data — sample inquiry pipeline.</PreviewFootnote>
          </div>
        </Card>

        {/* Project & task health */}
        <Card className="rise xl:col-span-4">
          <CardHeader
            title="Projects & task load"
            description="Portfolio health and task distribution (preview)."
            action={
              <Link href="/projects" aria-label="Open projects" className="text-primary hover:underline">
                <FolderKanban aria-hidden="true" className="h-4 w-4" />
              </Link>
            }
          />
          <div className="mt-4 space-y-4 px-4 sm:px-5">
            <div>
              <p className="eyebrow mb-2">Project health</p>
              <ul className="space-y-2">
                {projectHealth.map((entry) => (
                  <li key={entry.health} className="flex items-center justify-between">
                    <Badge tone={projectHealthTone(entry.health)} dot>
                      {titleCase(entry.health)}
                    </Badge>
                    <span className="font-mono text-sm text-foreground">{entry.count}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="eyebrow mb-2">Task load by status</p>
              <ul className="grid grid-cols-2 gap-x-4 gap-y-1.5">
                {taskLoad.map((entry) => (
                  <li key={entry.status} className="flex items-center justify-between text-xs">
                    <Badge tone={taskStatusTone(entry.status)}>{titleCase(entry.status)}</Badge>
                    <span className="font-mono text-foreground">{entry.count}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="mt-4">
            <PreviewFootnote>Preview data — sample portfolio and tasks.</PreviewFootnote>
          </div>
        </Card>

        {/* Integrations & system */}
        <Card className="rise xl:col-span-7">
          <CardHeader
            title="Integrations & system status"
            description="Service connections from the preview directory. No secrets are shown."
            action={
              <Link href="/integrations" className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
                Integrations
                <ArrowRight aria-hidden="true" className="h-3 w-3" />
              </Link>
            }
          />
          <div className="mt-3 overflow-x-auto scroll-thin">
            <table className="w-full text-left text-sm" style={{ minWidth: 520 }}>
              <caption className="sr-only">Preview integration statuses</caption>
              <thead>
                <tr className="border-b border-border text-[11px] uppercase tracking-[0.1em] text-faint">
                  <th scope="col" className="px-4 py-2 font-mono font-medium sm:px-5">Service</th>
                  <th scope="col" className="px-3 py-2 font-mono font-medium">Category</th>
                  <th scope="col" className="px-3 py-2 font-mono font-medium">Status</th>
                  <th scope="col" className="px-3 py-2 font-mono font-medium">Last sync</th>
                </tr>
              </thead>
              <tbody>
                {integrations.slice(0, 6).map((integration) => (
                  <tr key={integration.id} className="border-b border-border/70 last:border-0">
                    <td className="px-4 py-2.5 font-medium text-foreground sm:px-5">{integration.name}</td>
                    <td className="px-3 py-2.5 text-xs text-muted">{integration.category}</td>
                    <td className="px-3 py-2.5">
                      <Badge tone={integrationStatusTone(integration.status)} dot>
                        {titleCase(integration.status)}
                      </Badge>
                    </td>
                    <td className="px-3 py-2.5 font-mono text-xs text-muted">
                      {integration.lastSyncAt ? formatDateTime(integration.lastSyncAt) : "Never"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center gap-2 border-t border-border px-4 py-3 text-xs text-muted sm:px-5">
            <Badge tone={integrationIssues > 0 ? "warning" : "success"}>{integrationIssues} need attention</Badge>
            <span>
              {integrations.length} integration records in preview ·{" "}
              <Link href="/system-health" className="font-medium text-primary hover:underline">
                live backend health
              </Link>
            </span>
          </div>
        </Card>

        {/* Quick actions */}
        <Card className="rise xl:col-span-5">
          <CardHeader
            title="Quick actions"
            description="Navigation is open. State-changing actions show why they are locked."
          />
          <div className="mt-4 space-y-4 px-4 sm:px-5">
            <div className="grid gap-2 sm:grid-cols-2">
              <Link href="/approvals" className={buttonClass("secondary", "sm")}>
                <ShieldCheck aria-hidden="true" className="h-3.5 w-3.5" />
                Review approvals
              </Link>
              <Link href="/whatsapp" className={buttonClass("secondary", "sm")}>
                <MessageCircle aria-hidden="true" className="h-3.5 w-3.5" />
                Open inbox
              </Link>
              <Link href="/tasks" className={buttonClass("secondary", "sm")}>
                <ListChecks aria-hidden="true" className="h-3.5 w-3.5" />
                Open task board
              </Link>
              <Link href="/system-health" className={buttonClass("secondary", "sm")}>
                <RefreshCw aria-hidden="true" className="h-3.5 w-3.5" />
                Check system health
              </Link>
            </div>
            <div className="rounded-lg border border-border bg-surface-2/50 p-3">
              <p className="eyebrow mb-3">Guarded actions (fail closed)</p>
              <div className="flex flex-wrap items-start gap-x-6 gap-y-3">
                <Button variant="primary" size="sm" lockReason={sendGuard.reason ?? undefined}>
                  Send WhatsApp update
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  lockReason={orchestrationGuard.reason ?? undefined}
                  icon={<Workflow aria-hidden="true" className="h-3.5 w-3.5" />}
                >
                  Re-run failed workflow
                </Button>
                <Button variant="ghost" size="sm" lockReason={settingsGuard.reason ?? undefined}>
                  Save workspace settings
                </Button>
              </div>
              <div className="mt-3">
                <Callout tone="neutral" icon={<ShieldCheck aria-hidden="true" className="h-3.5 w-3.5" />}>
                  No auth provider and no write APIs are connected. Actions stay disabled rather than pretending to
                  succeed.
                </Callout>
              </div>
            </div>
          </div>
          <div className="mt-4" />
        </Card>
      </div>

      <PreviewFootnote>
        Preview data across Overview except the System status strip, which performs a live server-side check of the
        configured backend health endpoint.
      </PreviewFootnote>
    </div>
  );
}
