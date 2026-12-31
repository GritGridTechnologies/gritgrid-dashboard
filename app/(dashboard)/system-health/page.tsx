import type { Metadata } from "next";
import { getPrincipal } from "@/lib/api/auth";
import { getSystemSnapshot } from "@/lib/data/system";
import { SystemHealthView } from "@/components/modules/system-health-view";

export const metadata: Metadata = { title: "System Health" };

export const dynamic = "force-dynamic";

export default async function SystemHealthPage() {
  const [principal, snapshot] = await Promise.all([getPrincipal(), getSystemSnapshot()]);
  return <SystemHealthView principal={principal} initialSnapshot={snapshot} />;
}
