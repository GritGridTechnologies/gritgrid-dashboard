import Link from "next/link";
import {
  Activity,
  ArrowRight,
  CalendarCheck,
  CircleAlert,
  FolderKanban,
  HeartPulse,
  Inbox,
  ListChecks,
  MessageCircle,
  ShieldCheck,
  Users,
} from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge, StatusDot } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { DataSourceBadge, PreviewNotice } from "@/components/ui/data-source";
import { ChartCard } from "@/components/charts/chart-card";
import {
  AttendanceTrendChart,
  DonutChart,
  ProgressBars,
  SimpleBarChart,
  StackedOutcomeChart,
} from "@/components/charts/charts";
import { getOverview } from "@/lib/services/overview";
import { ENDPOINTS } from "@/lib/backend/endpoints";
import { ACTIVITY_STATUS_TONE, HEALTH_LABEL } from "@/lib/ui/tones";
import { formatNumber, formatPercent, formatRelative, titleCase } from "@/lib/utils";
import { requireDashboardSession } from "@/lib/auth/guards";

export const metadata = { title: "Overview" };
export const dynamic = "force-dynamic";

const INLINE_LINK =
  "inline-flex items-center gap-1 rounded text-xs font-semibold text-lavender-blue transition-colors hover:text-lavender hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lavender focus-visible:ring-offset-2 focus-visible:ring-offset-surface";

export default async function OverviewPage() {
  await requireDashboardSession();
  const data = await getOverview();
  const { metrics, health } = data;
  const hasPreview = data.provenance.some((p) => p.source === "preview");
  const now = new Date();

  const attendancePoints = data.charts.attendanceTrend.slice(-10).map((point) => point.presentPct);
  const latestAttendance = attendancePoints[attendancePoints.length - 1];
  const priorAttendance = attendancePoints[attendancePoints.length - 2];
  const attendanceDelta =
    latestAttendance !== undefined && priorAttendance !== undefined
      ? {
          value: `${Math.abs(latestAttendance - priorAttendance).toFixed(1)} pts`,
          direction: latestAttendance >= priorAttendance ? ("up" as const) : ("down" as const),
          isGood: latestAttendance >= priorAttendance,
        }
      : undefined;
  const workforceActivePct = metrics.workforce.total ? (metrics.workforce.active / metrics.workforce.total) * 100 : 0;
  const tasksCompletedPct = metrics.tasks.open + metrics.tasks.done ? (metrics.tasks.done / (metrics.tasks.open + metrics.tasks.done)) * 100 : 0;

  return (
    <div className="space-y-5">
      <section className="hero-surface relative overflow-hidden rounded-2xl border border-white/[0.06] p-4 shadow-card sm:p-5">
        <PageHeader
          eyebrow="Company operations"
          title="Overview"
          description="One operating picture across workforce, attendance, customers, delivery, automation and governance."
          badge={hasPreview ? <DataSourceBadge source="preview" reason={data.previewReasons[0]} /> : <DataSourceBadge source="live" />}
          actions={
            <Link href="/system-health" className={buttonClasses("secondary", "md")}>
              <HeartPulse className="h-4 w-4 text-teal" aria-hidden="true" />
              System health
            </Link>
          }
        />
      </section>

      {hasPreview ? (
        <PreviewNotice
          reason={data.previewReasons[0] ?? "Most module endpoints are not available on the backend yet."}
          endpoint={ENDPOINTS.overview}
          checkedAt={data.provenance.length ? health.checkedAt : undefined}
        />
      ) : null}

      <section aria-label="Key metrics" className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          href="/employees"
          label="Workforce"
          value={formatNumber(metrics.workforce.active)}
          hint={`active of ${metrics.workforce.total} · ${metrics.workforce.departments} departments · ${metrics.workforce.onLeave} on leave`}
          icon={<Users className="h-4 w-4" aria-hidden="true" />}
          tone="lavender"
          meter={workforceActivePct}
        />
        <StatCard
          href="/attendance"
          label="Attendance today"
          value={formatPercent(metrics.attendance.presentPct, 1)}
          hint={`vs prior day · ${metrics.attendance.present} present · ${metrics.attendance.late} late · ${metrics.attendance.absent} absent · ${metrics.attendance.leave} on leave`}
          icon={<CalendarCheck className="h-4 w-4" aria-hidden="true" />}
          tone={metrics.attendance.presentPct >= 90 ? "emerald" : "gold"}
          trend={attendancePoints}
          delta={attendanceDelta}
          meter={metrics.attendance.presentPct}
        />
        <StatCard
          href="/inquiries"
          label="Open inquiries"
          value={formatNumber(metrics.inquiries.open)}
          hint={`${metrics.inquiries.fresh} new awaiting triage`}
          icon={<Inbox className="h-4 w-4" aria-hidden="true" />}
          tone="teal"
        />
        <StatCard
          href="/projects"
          label="Active projects"
          value={formatNumber(metrics.projects.active)}
          hint={`${metrics.projects.atRisk} at risk · ${metrics.projects.onHold} on hold · avg ${metrics.projects.avgProgress}% complete`}
          icon={<FolderKanban className="h-4 w-4" aria-hidden="true" />}
          tone={metrics.projects.atRisk > 0 ? "gold" : "lavender"}
          meter={metrics.projects.avgProgress}
        />
        <StatCard
          href="/tasks"
          label="Open tasks"
          value={formatNumber(metrics.tasks.open)}
          hint={`${metrics.tasks.overdue} overdue · ${metrics.tasks.done} completed`}
          icon={<ListChecks className="h-4 w-4" aria-hidden="true" />}
          tone={metrics.tasks.overdue > 0 ? "coral" : "teal"}
          meter={tasksCompletedPct}
        />
        <StatCard
          href="/whatsapp"
          label="WhatsApp open"
          value={formatNumber(metrics.whatsapp.open)}
          hint={`conversations open or pending · ${metrics.whatsapp.unread} unread · ${metrics.whatsapp.failed} failed sends`}
          icon={<MessageCircle className="h-4 w-4" aria-hidden="true" />}
          tone={metrics.whatsapp.failed > 0 ? "coral" : "emerald"}
        />
        <StatCard
          href="/approvals"
          label="Pending approvals"
          value={formatNumber(metrics.approvals.pending)}
          hint={`${metrics.approvals.highRisk} high risk awaiting decision`}
          icon={<ShieldCheck className="h-4 w-4" aria-hidden="true" />}
          tone={metrics.approvals.highRisk > 0 ? "coral" : metrics.approvals.pending > 0 ? "gold" : "neutral"}
        />
        <StatCard
          href="/system-health"
          label="Backend health"
          value={HEALTH_LABEL[health.status]}
          hint={
            health.reachable
              ? `API ${health.api} · database ${health.database} · ${health.latencyMs ?? "—"} ms`
              : health.message
          }
          icon={<HeartPulse className="h-4 w-4" aria-hidden="true" />}
          tone={health.status === "healthy" ? "emerald" : health.status === "unknown" ? "neutral" : "coral"}
        />
      </section>

      <section aria-label="Operational charts" className="grid gap-3.5 lg:grid-cols-3">
        <ChartCard
          className="lg:col-span-2"
          title="Attendance rate trend"
          description="Share of the workforce present (including late and remote) across recent working days."
          action={<Badge tone="purple">14-day window</Badge>}
        >
          <AttendanceTrendChart data={data.charts.attendanceTrend} />
        </ChartCard>

        <ChartCard title="Tasks by status" description="Current distribution across the task board.">
          <DonutChart
            data={metrics.tasks.byStatus}
            ariaLabel="Task count by status"
            centerValue={formatNumber(metrics.tasks.open + metrics.tasks.done)}
            centerLabel="Tasks"
          />
        </ChartCard>

        <ChartCard title="Project progress" description="Completion percentage for active and at-risk projects.">
          <ProgressBars
            items={data.charts.projectProgress.map((p) => ({
              name: p.name,
              value: p.progress,
              tone: p.status === "at_risk" ? "danger" : p.status === "on_hold" ? "navy" : "brand",
              sub: titleCase(p.status),
            }))}
          />
        </ChartCard>

        <ChartCard title="Inquiries by source" description="Where inbound demand originated.">
          <SimpleBarChart data={metrics.inquiries.bySource} ariaLabel="Inquiries by source" />
        </ChartCard>

        <ChartCard title="WhatsApp message status" description="Delivery state of recent outbound and inbound messages.">
          <DonutChart
            data={metrics.whatsapp.byStatus}
            ariaLabel="WhatsApp messages by delivery status"
            centerValue={formatNumber(Number(metrics.whatsapp.byStatus.reduce((s, d) => s + d.value, 0)))}
            centerLabel="Messages"
          />
        </ChartCard>

        <ChartCard
          className="lg:col-span-2"
          title="AI agent outcomes"
          description="Recent run outcomes per agent. Cost data is only shown when the backend reports it."
          action={
            <Link href="/ai-agents" className={INLINE_LINK}>
              View agents
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          }
        >
          <StackedOutcomeChart data={data.charts.agentOutcomes} />
        </ChartCard>

        <Card>
          <CardHeader
            title="Data provenance"
            description="Exactly which parts of this page come from the live backend."
            action={<Badge tone={hasPreview ? "info" : "success"}>{hasPreview ? "Mixed" : "Live"}</Badge>}
          />
          <CardContent className="space-y-3">
            <ul className="space-y-2">
              {data.provenance.map((p) => (
                <li key={p.label} className="flex items-center justify-between gap-3 text-sm">
                  <span className="text-muted">{p.label}</span>
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink">
                    <StatusDot tone={p.source === "live" ? "success" : "info"} />
                    {p.source === "live" ? "Live" : "Preview"}
                  </span>
                </li>
              ))}
            </ul>
            {health.reachable ? (
              <p className="rounded-lg border border-success/20 bg-success/[0.07] px-3 py-2 text-xs leading-relaxed text-muted">
                Live check: <span className="font-mono text-ink">{health.endpoint}</span> responded HTTP {health.httpStatus} in {health.latencyMs} ms.
              </p>
            ) : null}
          </CardContent>
        </Card>
      </section>

      <section aria-label="Activity and attention" className="grid gap-3.5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Recent company activity"
            description="Latest actions across all modules."
            action={
              <Link href="/company-activity" className={INLINE_LINK}>
                View timeline <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </Link>
            }
          />
          <CardContent className="p-0">
            {data.activity.length === 0 ? (
              <p className="px-4 py-8 text-center text-sm text-muted">No activity recorded yet.</p>
            ) : (
              <ul className="divide-y divide-line">
                {data.activity.map((event) => (
                  <li key={event.id} className="flex items-start gap-3 px-4 py-3 transition-colors hover:bg-white/[0.03]">
                    <span className="mt-1.5">
                      <StatusDot tone={ACTIVITY_STATUS_TONE[event.status]} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm text-ink">
                        <span className="font-semibold">{event.actorName}</span>
                        <span className="text-muted"> · {event.action.replace(/\./g, " ")}</span>
                      </p>
                      <p className="mt-0.5 line-clamp-1 text-xs text-muted">{event.detail}</p>
                    </div>
                    <div className="shrink-0 text-right">
                      <Badge tone="outline">{event.module}</Badge>
                      <p className="mt-1 text-[11px] text-faint">{formatRelative(event.timestamp, now)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader
            title="Needs attention"
            description="Items that need an owner or a decision."
            action={<Badge tone={data.attention.length ? "warn" : "neutral"}>{data.attention.length}</Badge>}
          />
          <CardContent className="p-0">
            {data.attention.length === 0 ? (
              <div className="flex flex-col items-center px-4 py-10 text-center">
                <Activity className="h-5 w-5 text-accent" aria-hidden="true" />
                <p className="mt-3 text-sm font-medium text-ink">No open attention items</p>
                <p className="mt-1 text-xs text-muted">Projects, tasks, messaging and health look clear.</p>
              </div>
            ) : (
              <ul className="divide-y divide-line">
                {data.attention.map((item) => (
                  <li key={item.id}>
                    <Link
                      href={item.href}
                      className="group flex items-start gap-3 px-4 py-3 transition-colors hover:bg-white/[0.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-lavender"
                    >
                      <span className="mt-1">
                        <CircleAlert
                          className={`h-4 w-4 ${item.severity === "high" ? "text-danger" : item.severity === "medium" ? "text-warn" : "text-accent"}`}
                          aria-hidden="true"
                        />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-medium text-ink transition-colors group-hover:text-lavender">{item.title}</span>
                          <Badge tone={item.severity === "high" ? "danger" : item.severity === "medium" ? "warn" : "info"}>
                            {item.severity}
                          </Badge>
                        </span>
                        <span className="mt-0.5 block text-xs leading-relaxed text-muted">{item.detail}</span>
                      </span>
                      <ArrowRight className="mt-1 h-3.5 w-3.5 shrink-0 text-faint transition-transform group-hover:translate-x-0.5 group-hover:text-lavender" aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
