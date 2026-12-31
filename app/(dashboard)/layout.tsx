import { AppShell } from "@/components/shell/app-shell";
import { getPrincipal } from "@/lib/api/auth";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const principal = await getPrincipal();
  return <AppShell principal={principal}>{children}</AppShell>;
}
