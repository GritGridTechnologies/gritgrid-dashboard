import { Lock } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Badge } from "@/components/ui/badge";
import { DataSourceBadge, PreviewNotice } from "@/components/ui/data-source";
import { AttendanceDashboard } from "@/components/modules/attendance-dashboard";
import { getAttendance } from "@/lib/services/modules";
import { ENDPOINTS } from "@/lib/backend/endpoints";

export const metadata = { title: "Attendance" };
export const dynamic = "force-dynamic";

export default async function AttendancePage() {
  const attendance = await getAttendance();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="People"
        title="Attendance"
        description="Read-only attendance reporting for the current window with date, department and employee filters."
        badge={
          <>
            <DataSourceBadge source={attendance.source} state={attendance.state} reason={attendance.reason} />
            <Badge tone="navy">
              <Lock className="h-3 w-3" aria-hidden="true" />
              Read-only
            </Badge>
          </>
        }
      />

      <div className="flex items-start gap-2.5 rounded-xl border border-line bg-surface px-4 py-3 text-xs leading-relaxed text-muted">
        <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
        <p>
          Attendance records are managed by the HR backend and time-capture sources. This dashboard intentionally provides no edit
          controls — corrections are made in the HR system of record so the audit trail stays intact.
        </p>
      </div>

      {attendance.source === "preview" || attendance.warning ? (
        <PreviewNotice reason={attendance.reason} state={attendance.state} warning={attendance.warning} endpoint={ENDPOINTS.attendance} checkedAt={attendance.checkedAt} />
      ) : null}

      <AttendanceDashboard records={attendance.data} />
    </div>
  );
}
