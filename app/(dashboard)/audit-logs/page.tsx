import type { Metadata } from "next";
import { getPrincipal } from "@/lib/api/auth";
import { PREVIEW_AUDIT_LOGS } from "@/lib/data/preview";
import { AuditLogsView } from "@/components/modules/audit-logs-view";

export const metadata: Metadata = { title: "Audit Logs" };

export default async function AuditLogsPage() {
  const principal = await getPrincipal();
  return <AuditLogsView principal={principal} entries={PREVIEW_AUDIT_LOGS} />;
}
