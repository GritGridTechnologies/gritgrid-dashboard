import type { Metadata } from "next";
import { getPrincipal } from "@/lib/api/auth";
import { PREVIEW_APPROVALS } from "@/lib/data/preview";
import { ApprovalsView } from "@/components/modules/approvals-view";

export const metadata: Metadata = { title: "Approvals" };

export default async function ApprovalsPage() {
  const principal = await getPrincipal();
  return <ApprovalsView principal={principal} approvals={PREVIEW_APPROVALS} />;
}
