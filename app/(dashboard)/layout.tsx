import { AppShell } from "@/components/layout/app-shell";
import { requireDashboardSession } from "@/lib/auth/guards";
import { getShellData } from "@/lib/services/shell";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  await requireDashboardSession();
  const shell = await getShellData();
  return <AppShell shell={shell}>{children}</AppShell>;
}
