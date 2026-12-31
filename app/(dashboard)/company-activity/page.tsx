import { PageHeader } from "@/components/ui/page-header";
import { DataSourceBadge, PreviewNotice } from "@/components/ui/data-source";
import { ActivityTimeline } from "@/components/modules/activity-timeline";
import { getActivity } from "@/lib/services/modules";
import { ENDPOINTS } from "@/lib/backend/endpoints";

export const metadata = { title: "Company Activity" };
export const dynamic = "force-dynamic";

export default async function CompanyActivityPage() {
  const activity = await getActivity();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Workspace"
        title="Company Activity"
        description="Every recorded action across people, customers, delivery, automation and governance in one searchable timeline."
        badge={<DataSourceBadge source={activity.source} state={activity.state} reason={activity.reason} />}
      />
      {activity.source === "preview" || activity.warning ? (
        <PreviewNotice reason={activity.reason} state={activity.state} warning={activity.warning} endpoint={ENDPOINTS.activity} checkedAt={activity.checkedAt} />
      ) : null}
      <ActivityTimeline events={activity.data} />
    </div>
  );
}
