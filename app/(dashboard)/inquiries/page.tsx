import type { Metadata } from "next";
import { getPrincipal } from "@/lib/api/auth";
import { PREVIEW_EMPLOYEES, PREVIEW_INQUIRIES } from "@/lib/data/preview";
import { InquiriesView } from "@/components/modules/inquiries-view";

export const metadata: Metadata = { title: "Inquiries" };

export default async function InquiriesPage() {
  const principal = await getPrincipal();
  const owners = PREVIEW_EMPLOYEES.filter((employee) => employee.status !== "inactive").map((employee) => ({
    id: employee.id,
    name: employee.name,
  }));
  return <InquiriesView principal={principal} inquiries={PREVIEW_INQUIRIES} owners={owners} />;
}
