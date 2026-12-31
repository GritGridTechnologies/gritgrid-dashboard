import type { Metadata } from "next";
import { getPrincipal } from "@/lib/api/auth";
import { getOverviewData } from "@/lib/data/overview";
import { OverviewView } from "@/components/modules/overview-view";

export const metadata: Metadata = { title: "Overview" };

export default async function OverviewPage() {
  const [principal, data] = await Promise.all([getPrincipal(), getOverviewData()]);
  return <OverviewView principal={principal} data={data} />;
}
