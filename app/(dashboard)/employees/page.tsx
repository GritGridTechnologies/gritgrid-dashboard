import type { Metadata } from "next";
import { getPrincipal } from "@/lib/api/auth";
import { PREVIEW_EMPLOYEES } from "@/lib/data/preview";
import { EmployeesView } from "@/components/modules/employees-view";

export const metadata: Metadata = { title: "Employees" };

export default async function EmployeesPage() {
  const principal = await getPrincipal();
  return <EmployeesView principal={principal} employees={PREVIEW_EMPLOYEES} />;
}
