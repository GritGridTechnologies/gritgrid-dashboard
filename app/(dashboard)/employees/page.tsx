import { Users, UserCheck, UserMinus, Building2 } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { DataSourceBadge, PreviewNotice } from "@/components/ui/data-source";
import { EmployeeDirectory } from "@/components/modules/employee-directory";
import { getEmployees } from "@/lib/services/modules";
import { ENDPOINTS } from "@/lib/backend/endpoints";
import { getSession } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";
import { requireDashboardSession } from "@/lib/auth/guards";

export const metadata = { title: "Employees" };
export const dynamic = "force-dynamic";

export default async function EmployeesPage() {
  await requireDashboardSession();
  const [employees, session] = await Promise.all([getEmployees(), getSession()]);
  const data = employees.data;
  const departments = [...new Set(data.map((e) => e.department))].sort();
  const canManage = session.status === "authenticated" && can(session.viewer.role, "employees:write");
  const permissionMessage =
    session.status === "authenticated"
      ? `Your role (${session.viewer.role}) does not include "Manage employees". Ask an administrator for access.`
      : `${session.reason} Employee changes stay locked until an authenticated operator session can be verified.`;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="People"
        title="Employees"
        description="Company directory with roles, departments, employment status and profile records."
        badge={<DataSourceBadge source={employees.source} reason={employees.reason} />}
      />
      {employees.source === "preview" ? (
        <PreviewNotice reason={employees.reason} endpoint={ENDPOINTS.employees} checkedAt={employees.checkedAt} />
      ) : null}

      <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total employees" value={data.length} icon={<Users className="h-4 w-4" aria-hidden="true" />} tone="lavender" />
        <StatCard
          label="Active"
          value={data.filter((e) => e.status === "active").length}
          icon={<UserCheck className="h-4 w-4" aria-hidden="true" />}
          tone="emerald"
        />
        <StatCard
          label="On leave"
          value={data.filter((e) => e.status === "on_leave").length}
          icon={<UserMinus className="h-4 w-4" aria-hidden="true" />}
          tone="gold"
        />
        <StatCard
          label="Departments"
          value={departments.length}
          icon={<Building2 className="h-4 w-4" aria-hidden="true" />}
          tone="teal"
        />
      </div>

      <EmployeeDirectory
        employees={data}
        departments={departments}
        canManage={canManage}
        permissionMessage={permissionMessage}
      />
    </div>
  );
}
