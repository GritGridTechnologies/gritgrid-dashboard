import type { Metadata } from "next";
import { getPrincipal } from "@/lib/api/auth";
import { PREVIEW_WA_TEMPLATES, PREVIEW_WA_THREADS } from "@/lib/data/preview";
import { WhatsAppView } from "@/components/modules/whatsapp-view";

export const metadata: Metadata = { title: "WhatsApp" };

export default async function WhatsAppPage() {
  const principal = await getPrincipal();
  return <WhatsAppView principal={principal} threads={PREVIEW_WA_THREADS} templates={PREVIEW_WA_TEMPLATES} />;
}
