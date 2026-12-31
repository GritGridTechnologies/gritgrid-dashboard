import type { Metadata } from "next";
import { getPrincipal } from "@/lib/api/auth";
import { PREVIEW_ACTIVITY } from "@/lib/data/preview";
import { ActivityView } from "@/components/modules/activity-view";

export const metadata: Metadata = { title: "Company Activity" };

export default async function ActivityPage() {
  const principal = await getPrincipal();
  return <ActivityView principal={principal} events={PREVIEW_ACTIVITY} />;
}
