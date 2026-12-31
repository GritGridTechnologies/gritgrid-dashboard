import type { Metadata } from "next";
import { getPrincipal } from "@/lib/api/auth";
import { PREVIEW_WORKSPACE_SETTINGS } from "@/lib/data/preview";
import { SettingsView } from "@/components/modules/settings-view";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const principal = await getPrincipal();
  return <SettingsView principal={principal} settings={PREVIEW_WORKSPACE_SETTINGS} />;
}
