import { Users, UserCheck, UserMinus, Building2 } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { DataSourceBadge, PreviewNotice } from "@/components/ui/data-source";
import { EmployeeDirectory } from "@/components/modules/employee-directory";
import { getEmployees } from "@/lib/services/modules";
import { ENDPOINTS } from "@/lib/backend/endpoints";
import { getSession } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";

export const metadata = { title: "Employees" };
export const dynamic = "force-dynamic";

export default async function EmployeesPage() {
  const [employees, session] = await Promise.all([getEmployees(), getSession()]);
  const data = employees.data;
  const departments = [...new Set(data.map((e) => e.department))].sort();
  const canManage = session.status === "authenticated" && can(session.viewer.role, "employees:manage");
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
        badge={<DataSourceBadge source={employees.source} state={employees.state} reason={employees.reason} />}
      />
      {employees.source === "preview" || employees.warning ? (
        <PreviewNotice reason={employees.reason} state={employees.state} warning={employees.warning} endpoint={ENDPOINTS.employees} checkedAt={employees.checkedAt} />
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total employees" value={data.length} icon={<Users className="h-4 w-4" aria-hidden="true" />} tone="navy" />
        <StatCard
          label="Active"
          value={data.filter((e) => e.status === "active").length}
          icon={<UserCheck className="h-4 w-4" aria-hidden="true" />}
          tone="brand"
        />
        <StatCard
          label="On leave"
          value={data.filter((e) => e.status === "on_leave").length}
          icon={<UserMinus className="h-4 w-4" aria-hidden="true" />}
          tone="warn"
        />
        <StatCard
          label="Departments"
          value={departments.length}
          icon={<Building2 className="h-4 w-4" aria-hidden="true" />}
          tone="neutral"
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
