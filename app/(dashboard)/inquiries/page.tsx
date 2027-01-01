import { Inbox, UserRoundX, Flame, CheckCircle2 } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { DataSourceBadge, PreviewNotice } from "@/components/ui/data-source";
import { InquiryInbox } from "@/components/modules/inquiry-inbox";
import { getEmployees, getInquiries } from "@/lib/services/modules";
import { ENDPOINTS } from "@/lib/backend/endpoints";
import { getSession } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";
import { requireDashboardSession } from "@/lib/auth/guards";

export const metadata = { title: "Inquiries" };
export const dynamic = "force-dynamic";

export default async function InquiriesPage() {
  await requireDashboardSession();
  const [inquiries, employees, session] = await Promise.all([getInquiries(), getEmployees(), getSession()]);
  const data = inquiries.data;
  const openStatuses = new Set(["new", "in_progress", "waiting"]);
  const open = data.filter((i) => openStatuses.has(i.status));
  const unassigned = open.filter((i) => i.assigneeId === null);
  const highPriority = open.filter((i) => i.priority === "high");
  const resolved = data.filter((i) => i.status === "resolved" || i.status === "closed");

  const canWrite = session.status === "authenticated" && can(session.viewer.role, "inquiries:write");
  const permissionMessage =
    session.status === "authenticated"
      ? `Your role (${session.viewer.role}) does not include "Update inquiries".`
      : `${session.reason} Inquiry updates stay locked until an operator session can be verified.`;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Customers"
        title="Inquiries"
        description="Inbound demand from every source with assignment, status and notes workflows."
        badge={<DataSourceBadge source={inquiries.source} reason={inquiries.reason} />}
      />
      {inquiries.source === "preview" ? (
        <PreviewNotice reason={inquiries.reason} endpoint={ENDPOINTS.inquiries} checkedAt={inquiries.checkedAt} />
      ) : null}

      <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Open inquiries" value={open.length} hint={`${data.length} total in inbox`} icon={<Inbox className="h-4 w-4" aria-hidden="true" />} tone="brand" />
        <StatCard label="Unassigned" value={unassigned.length} hint="Open inquiries without an owner" icon={<UserRoundX className="h-4 w-4" aria-hidden="true" />} tone={unassigned.length > 0 ? "warn" : "neutral"} />
        <StatCard label="High priority open" value={highPriority.length} hint="Needs prompt response" icon={<Flame className="h-4 w-4" aria-hidden="true" />} tone={highPriority.length > 0 ? "danger" : "neutral"} />
        <StatCard label="Resolved / closed" value={resolved.length} hint="Completed conversations" icon={<CheckCircle2 className="h-4 w-4" aria-hidden="true" />} tone="emerald" />
      </div>

      <InquiryInbox
        inquiries={data}
        employees={employees.data}
        canWrite={canWrite}
        permissionMessage={permissionMessage}
      />
    </div>
  );
}
