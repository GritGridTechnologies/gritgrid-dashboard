import type { Metadata } from "next";
import { getPrincipal } from "@/lib/api/auth";
import { PREVIEW_INTEGRATIONS } from "@/lib/data/preview";
import { IntegrationsView } from "@/components/modules/integrations-view";

export const metadata: Metadata = { title: "Integrations" };

export default async function IntegrationsPage() {
  const principal = await getPrincipal();
  return <IntegrationsView principal={principal} integrations={PREVIEW_INTEGRATIONS} />;
}
