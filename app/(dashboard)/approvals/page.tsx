import { CheckCircle2, Clock3, ShieldAlert, XCircle } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { DataSourceBadge, PreviewNotice } from "@/components/ui/data-source";
import { ApprovalsQueue } from "@/components/modules/approvals-queue";
import { getApprovals } from "@/lib/services/modules";
import { ENDPOINTS } from "@/lib/backend/endpoints";
import { getSession } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";
import { requireDashboardSession } from "@/lib/auth/guards";

export const metadata = { title: "Approvals" };
export const dynamic = "force-dynamic";

export default async function ApprovalsPage() {
  await requireDashboardSession();
  const [approvals, session] = await Promise.all([getApprovals(), getSession()]);
  const data = approvals.data;
  const pending = data.filter((a) => a.status === "pending");
  const highRisk = pending.filter((a) => a.risk === "high");
  const approved = data.filter((a) => a.status === "approved");
  const rejected = data.filter((a) => a.status === "rejected");

  const canDecide = session.status === "authenticated" && can(session.viewer.role, "approvals:decide");
  const permissionMessage =
    session.status === "authenticated"
      ? `Your role (${session.viewer.role}) does not include "Decide approvals".`
      : `${session.reason} Approve and reject require a verified operator session with the "Decide approvals" capability.`;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Governance"
        title="Approvals"
        description="Human approval queue for sensitive operations — customer messaging, access changes, workflow actions, project changes and security configuration."
        badge={<DataSourceBadge source={approvals.source} reason={approvals.reason} />}
      />
      {approvals.source === "preview" ? (
        <PreviewNotice reason={approvals.reason} endpoint={ENDPOINTS.approvals} checkedAt={approvals.checkedAt} />
      ) : null}

      <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Pending decisions" value={pending.length} hint={`${data.length} total requests`} icon={<Clock3 className="h-4 w-4" aria-hidden="true" />} tone={pending.length > 0 ? "warn" : "neutral"} />
        <StatCard label="High risk pending" value={highRisk.length} hint="Needs senior review" icon={<ShieldAlert className="h-4 w-4" aria-hidden="true" />} tone={highRisk.length > 0 ? "danger" : "neutral"} />
        <StatCard label="Approved" value={approved.length} hint="Recorded decisions" icon={<CheckCircle2 className="h-4 w-4" aria-hidden="true" />} tone="emerald" />
        <StatCard label="Rejected" value={rejected.length} hint="With documented reasons" icon={<XCircle className="h-4 w-4" aria-hidden="true" />} tone="neutral" />
      </div>

      <div className="flex items-start gap-2.5 rounded-xl border border-line bg-surface px-4 py-3 text-xs leading-relaxed text-muted">
        <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted" aria-hidden="true" />
        <p>
          Decisions are enforced server-side: the operator session is verified, the <span className="font-mono text-ink">approvals:decide</span> capability
          is checked, explicit confirmation is required, and every attempt — approved, rejected, denied or blocked — is written to the audit trail.
        </p>
      </div>

      <ApprovalsQueue approvals={data} canDecide={canDecide} permissionMessage={permissionMessage} />
    </div>
  );
}
