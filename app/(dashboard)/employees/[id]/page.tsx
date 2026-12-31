import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Mail, MapPin, Phone, UserRound } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/form";
import { DataSourceBadge, PreviewNotice } from "@/components/ui/data-source";
import { Table, TableWrap, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { EmployeeEditButton } from "@/components/modules/employee-edit-button";
import { getAttendance, getEmployees, getInquiries, getTasks } from "@/lib/services/modules";
import { ENDPOINTS } from "@/lib/backend/endpoints";
import { getSession } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";
import { ATTENDANCE_TONE, EMPLOYEE_STATUS_TONE, TASK_STATUS_TONE, TASK_STATUS_LABEL } from "@/lib/ui/tones";
import { formatDate, formatTime, titleCase } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const employees = await getEmployees();
  const employee = employees.data.find((e) => e.id === id);
  return { title: employee ? employee.name : "Employee" };
}

export default async function EmployeeDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [employees, attendance, tasks, inquiries, session] = await Promise.all([
    getEmployees(),
    getAttendance(),
    getTasks(),
    getInquiries(),
    getSession(),
  ]);
  const employee = employees.data.find((e) => e.id === id);
  if (!employee) notFound();

  const departments = [...new Set(employees.data.map((e) => e.department))].sort();
  const canManage = session.status === "authenticated" && can(session.viewer.role, "employees:manage");
  const permissionMessage =
    session.status === "authenticated"
      ? `Your role (${session.viewer.role}) does not include "Manage employees".`
      : `${session.reason} Employee changes stay locked until an operator session can be verified.`;

  const empAttendance = attendance.data.filter((r) => r.employeeId === employee.id).sort((a, b) => b.date.localeCompare(a.date));
  const presentDays = empAttendance.filter((r) => r.status === "present" || r.status === "late" || r.status === "remote").length;
  const attendanceRate = empAttendance.length ? Math.round((presentDays / empAttendance.length) * 100) : 0;
  const empTasks = tasks.data.filter((t) => t.assigneeId === employee.id);
  const openTasks = empTasks.filter((t) => t.status !== "done");
  const empInquiries = inquiries.data.filter((i) => i.assigneeId === employee.id);

  return (
    <div className="space-y-6">
      <Link href="/employees" className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-ink">
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        Back to Employees
      </Link>

      <PageHeader
        title={employee.name}
        eyebrow={employee.department}
        description={`${employee.role} · ${employee.location}`}
        badge={<DataSourceBadge source={employees.source} state={employees.state} reason={employees.reason} />}
        actions={
          <EmployeeEditButton
            employee={employee}
            departments={departments}
            canManage={canManage}
            permissionMessage={permissionMessage}
          />
        }
      />

      {employees.source === "preview" || employees.warning ? (
        <PreviewNotice reason={employees.reason} state={employees.state} warning={employees.warning} endpoint={ENDPOINTS.employees} checkedAt={employees.checkedAt} />
      ) : null}

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Profile" description="Identity and employment record." />
          <CardContent className="space-y-5">
            <div className="flex flex-wrap items-center gap-4">
              <Avatar name={employee.name} size="lg" />
              <div>
                <p className="text-lg font-semibold text-ink">{employee.name}</p>
                <p className="text-sm text-muted">{employee.role}</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <Badge tone={EMPLOYEE_STATUS_TONE[employee.status]}>{titleCase(employee.status)}</Badge>
                  <Badge tone="outline">{titleCase(employee.employmentType)}</Badge>
                  <Badge tone="outline">{employee.id}</Badge>
                </div>
              </div>
            </div>
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <div className="rounded-lg border border-line bg-surface-2 p-3">
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-faint">Email</dt>
                <dd className="mt-1 flex items-center gap-2 break-all text-ink">
                  <Mail className="h-3.5 w-3.5 shrink-0 text-muted" aria-hidden="true" />
                  {employee.email}
                </dd>
              </div>
              <div className="rounded-lg border border-line bg-surface-2 p-3">
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-faint">Phone</dt>
                <dd className="mt-1 flex items-center gap-2 text-ink">
                  <Phone className="h-3.5 w-3.5 shrink-0 text-muted" aria-hidden="true" />
                  {employee.phone}
                </dd>
              </div>
              <div className="rounded-lg border border-line bg-surface-2 p-3">
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-faint">Location</dt>
                <dd className="mt-1 flex items-center gap-2 text-ink">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-muted" aria-hidden="true" />
                  {employee.location}
                </dd>
              </div>
              <div className="rounded-lg border border-line bg-surface-2 p-3">
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-faint">Joined</dt>
                <dd className="mt-1 font-mono text-xs text-ink">{formatDate(employee.joinedAt)}</dd>
              </div>
              <div className="rounded-lg border border-line bg-surface-2 p-3 sm:col-span-2">
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-faint">Manager</dt>
                <dd className="mt-1 flex items-center gap-2 text-ink">
                  <UserRound className="h-3.5 w-3.5 shrink-0 text-muted" aria-hidden="true" />
                  {employee.managerId && employee.managerName ? (
                    <Link href={`/employees/${employee.managerId}`} className="font-medium text-accent hover:text-lavender hover:underline">
                      {employee.managerName}
                    </Link>
                  ) : (
                    <span className="text-muted">Not assigned</span>
                  )}
                </dd>
              </div>
            </dl>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader title="Snapshot" description="Derived from attendance, tasks and inquiries." />
            <CardContent className="space-y-4">
              <div className="flex items-baseline justify-between">
                <span className="text-sm text-muted">Attendance rate</span>
                <span className="font-mono text-xl font-semibold text-ink">{attendanceRate}%</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-surface-2 ring-1 ring-inset ring-line">
                <div className="h-full rounded-full bg-brand" style={{ width: `${attendanceRate}%` }} />
              </div>
              <dl className="grid grid-cols-2 gap-3 text-sm">
                <div className="rounded-lg border border-line bg-surface-2 p-3">
                  <dt className="text-[11px] uppercase tracking-wide text-faint">Open tasks</dt>
                  <dd className="mt-1 font-mono text-lg font-semibold text-ink">{openTasks.length}</dd>
                </div>
                <div className="rounded-lg border border-line bg-surface-2 p-3">
                  <dt className="text-[11px] uppercase tracking-wide text-faint">Assigned inquiries</dt>
                  <dd className="mt-1 font-mono text-lg font-semibold text-ink">{empInquiries.length}</dd>
                </div>
              </dl>
              <p className="text-[11px] leading-relaxed text-faint">
                Based on {empAttendance.length} recorded attendance day{empAttendance.length === 1 ? "" : "s"} in the current data window.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="Recent attendance" description="Latest recorded attendance entries." action={<Link href="/attendance" className="rounded text-xs font-semibold text-accent hover:text-lavender hover:underline">Attendance dashboard</Link>} />
          <CardContent className="p-0">
            {empAttendance.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-muted">No attendance records in the current window.</p>
            ) : (
              <TableWrap>
                <Table className="min-w-[480px]">
                  <THead>
                    <TR className="hover:bg-transparent">
                      <TH>Date</TH>
                      <TH>Status</TH>
                      <TH>Check-in</TH>
                      <TH>Check-out</TH>
                    </TR>
                  </THead>
                  <TBody>
                    {empAttendance.slice(0, 6).map((r) => (
                      <TR key={r.id}>
                        <TD className="whitespace-nowrap font-mono text-xs text-muted">{formatDate(r.date)}</TD>
                        <TD><Badge tone={ATTENDANCE_TONE[r.status]}>{titleCase(r.status)}</Badge></TD>
                        <TD className="font-mono text-xs text-muted">{r.checkIn ? formatTime(r.checkIn) : "—"}</TD>
                        <TD className="font-mono text-xs text-muted">{r.checkOut ? formatTime(r.checkOut) : "—"}</TD>
                      </TR>
                    ))}
                  </TBody>
                </Table>
              </TableWrap>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader title="Assigned tasks" description="Tasks where this employee is the assignee." action={<Link href="/tasks" className="rounded text-xs font-semibold text-accent hover:text-lavender hover:underline">Task board</Link>} />
          <CardContent className="p-0">
            {empTasks.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-muted">No tasks are assigned to this employee.</p>
            ) : (
              <TableWrap>
                <Table className="min-w-[480px]">
                  <THead>
                    <TR className="hover:bg-transparent">
                      <TH>Task</TH>
                      <TH>Project</TH>
                      <TH>Status</TH>
                      <TH>Due</TH>
                    </TR>
                  </THead>
                  <TBody>
                    {empTasks.slice(0, 6).map((t) => (
                      <TR key={t.id}>
                        <TD>
                          <p className="font-medium text-ink">{t.title}</p>
                          <p className="font-mono text-[11px] text-faint">{t.key}</p>
                        </TD>
                        <TD className="text-muted">{t.projectName}</TD>
                        <TD><Badge tone={TASK_STATUS_TONE[t.status]}>{TASK_STATUS_LABEL[t.status]}</Badge></TD>
                        <TD className="whitespace-nowrap font-mono text-xs text-muted">{formatDate(t.dueDate)}</TD>
                      </TR>
                    ))}
                  </TBody>
                </Table>
              </TableWrap>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
