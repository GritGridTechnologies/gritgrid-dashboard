import { AppShell } from "@/components/layout/app-shell";
import { getShellData } from "@/lib/services/shell";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const shell = await getShellData();
  return <AppShell shell={shell}>{children}</AppShell>;
}
