"use client";

import { useMemo, useState } from "react";
import { ChevronRight, Lock, UserPlus, Users } from "lucide-react";
import {
  Avatar,
  Badge,
  Button,
  Callout,
  Card,
  CardHeader,
  DetailList,
  PageHeader,
  PreviewBadge,
  PreviewFootnote,
} from "@/components/ui/primitives";
import { DataTable, FilterBar, SearchInput, SelectFilter, Td, Th, Tr } from "@/components/ui/data";
import { Drawer } from "@/components/ui/overlays";
import { EmptyState, StateView } from "@/components/ui/states";
import { can, guardAction, type Principal } from "@/lib/auth/permissions";
import type { Employee } from "@/lib/data/types";
import { employeeStatusTone } from "@/lib/ui/tones";
import { formatDate, titleCase } from "@/lib/utils";

export function EmployeesView({ principal, employees }: { principal: Principal | null; employees: Employee[] }) {
  const [query, setQuery] = useState("");
  const [department, setDepartment] = useState("all");
  const [role, setRole] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const managerName = (managerId: string | null) =>
    managerId ? (employees.find((employee) => employee.id === managerId)?.name ?? "Unknown") : "—";

  const departmentOptions = useMemo(
    () => Array.from(new Set(employees.map((employee) => employee.department))).sort().map((value) => ({ value, label: value })),
    [employees],
  );
  const roleOptions = useMemo(
    () => Array.from(new Set(employees.map((employee) => employee.roleTitle))).sort().map((value) => ({ value, label: value })),
    [employees],
  );
  const statusOptions = useMemo(
    () =>
      Array.from(new Set(employees.map((employee) => employee.status))).map((value) => ({
        value,
        label: titleCase(value),
      })),
    [employees],
  );

  const filtersActive = query.trim() !== "" || department !== "all" || role !== "all" || statusFilter !== "all";
  const resetFilters = () => {
    setQuery("");
    setDepartment("all");
    setRole("all");
    setStatusFilter("all");
  };

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return employees.filter((employee) => {
      if (department !== "all" && employee.department !== department) return false;
      if (role !== "all" && employee.roleTitle !== role) return false;
      if (statusFilter !== "all" && employee.status !== statusFilter) return false;
      if (
        needle &&
        !`${employee.name} ${employee.code} ${employee.roleTitle} ${employee.department} ${employee.location}`
          .toLowerCase()
          .includes(needle)
      ) {
        return false;
      }
      return true;
    });
  }, [employees, query, department, role, statusFilter]);

  const selected = selectedId ? (employees.find((employee) => employee.id === selectedId) ?? null) : null;
  const manageGuard = guardAction(principal, "employees.manage", { apiBacked: false });
  const forbidden = principal !== null && !can(principal, "preview.read");
  const status = forbidden ? "forbidden" : employees.length === 0 ? "empty" : "ready";

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Console / Employees"
        title="Employee directory"
        description="Searchable directory of roles, departments, reporting lines and employment status. Contact details are intentionally omitted because no HR API is connected."
        meta={
          <>
            <PreviewBadge />
            <span className="text-xs text-muted">{employees.length} sample employee records</span>
          </>
        }
        actions={
          <Button
            variant="primary"
            lockReason={manageGuard.reason ?? undefined}
            icon={<UserPlus aria-hidden="true" className="h-4 w-4" />}
          >
            New employee
          </Button>
        }
      />

      <Callout tone="warning" title="Read-only in preview" icon={<Lock aria-hidden="true" className="h-4 w-4" />}>
        {manageGuard.detail ??
          "Employee writes require an authenticated principal with the employees.manage capability and a connected HR write API."}{" "}
        Create, edit and deactivate flows are disabled rather than faked.
      </Callout>

      <StateView
        status={status}
        forbiddenDescription="Your role does not grant access to the employee directory."
        emptyTitle="No employee records"
        emptyDescription="Employee records will appear here once an HR directory API is connected."
        loadingLabel="Loading employee directory"
      >
        <Card>
          <CardHeader
            title="Directory"
            description="Filter by department, role or status, or search by name, code or location."
            action={
              <Badge tone="neutral">
                {filtered.length} of {employees.length}
              </Badge>
            }
          />
          <div className="mt-3" />
          <FilterBar onReset={resetFilters} showReset={filtersActive}>
            <SearchInput value={query} onChange={setQuery} label="Search employees" placeholder="Search name, code, role or location" />
            <SelectFilter label="Filter by department" allLabel="All departments" value={department} onChange={setDepartment} options={departmentOptions} />
            <SelectFilter label="Filter by role" allLabel="All roles" value={role} onChange={setRole} options={roleOptions} />
            <SelectFilter label="Filter by status" allLabel="All statuses" value={statusFilter} onChange={setStatusFilter} options={statusOptions} />
          </FilterBar>

          {filtered.length === 0 ? (
            <div className="p-4 sm:p-5">
              <EmptyState
                title="No employees match these filters"
                description="Adjust the department, role or status filters, or clear the search."
                icon={<Users aria-hidden="true" className="h-5 w-5" />}
              />
            </div>
          ) : (
            <DataTable caption="Employee directory" minWidth={960}>
              <thead>
                <tr>
                  <Th>Employee</Th>
                  <Th>Role</Th>
                  <Th>Department</Th>
                  <Th>Status</Th>
                  <Th>Work mode</Th>
                  <Th>Location</Th>
                  <Th>Manager</Th>
                  <Th>Joined</Th>
                  <Th align="right">
                    <span className="sr-only">Open</span>
                  </Th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((employee) => (
                  <Tr key={employee.id}>
                    <Td>
                      <span className="flex items-center gap-2.5">
                        <Avatar name={employee.name} size="sm" />
                        <span className="min-w-0">
                          <span className="block truncate font-medium text-foreground">{employee.name}</span>
                          <span className="block font-mono text-[11px] text-faint">{employee.code}</span>
                        </span>
                      </span>
                    </Td>
                    <Td>{employee.roleTitle}</Td>
                    <Td>{employee.department}</Td>
                    <Td>
                      <Badge tone={employeeStatusTone(employee.status)} dot>
                        {titleCase(employee.status)}
                      </Badge>
                    </Td>
                    <Td className="text-muted">{titleCase(employee.workMode)}</Td>
                    <Td className="text-muted">{employee.location}</Td>
                    <Td className="text-muted">{managerName(employee.managerId)}</Td>
                    <Td className="whitespace-nowrap font-mono text-xs text-muted">{formatDate(employee.joinedAt)}</Td>
                    <Td align="right">
                      <button
                        type="button"
                        onClick={() => setSelectedId(employee.id)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border-strong bg-surface-2 text-muted transition-colors hover:bg-surface-3 hover:text-foreground"
                        aria-label={`Open employee profile: ${employee.name}`}
                      >
                        <ChevronRight aria-hidden="true" className="h-4 w-4" />
                      </button>
                    </Td>
                  </Tr>
                ))}
              </tbody>
            </DataTable>
          )}
          <PreviewFootnote />
        </Card>
      </StateView>

      <Drawer
        open={Boolean(selected)}
        onClose={() => setSelectedId(null)}
        eyebrow={selected ? `Employee · ${selected.code}` : "Employee"}
        title={selected ? selected.name : ""}
        subtitle={selected ? `${selected.roleTitle} · ${selected.department}` : undefined}
        footer={
          selected ? (
            <div className="flex flex-wrap items-start gap-3">
              <Button variant="secondary" lockReason={manageGuard.reason ?? undefined}>
                Edit employee
              </Button>
              <Button variant="danger" lockReason={manageGuard.reason ?? undefined}>
                Deactivate employee
              </Button>
            </div>
          ) : null
        }
      >
        {selected ? (
          <>
            <div className="flex items-center gap-3">
              <Avatar name={selected.name} />
              <div className="min-w-0">
                <p className="font-medium text-foreground">{selected.name}</p>
                <p className="text-xs text-muted">{selected.roleTitle}</p>
              </div>
              <Badge tone={employeeStatusTone(selected.status)} dot className="ml-auto">
                {titleCase(selected.status)}
              </Badge>
            </div>

            <section aria-label="Employment details">
              <p className="eyebrow mb-3">Employment</p>
              <DetailList
                items={[
                  { label: "Employee code", value: <span className="font-mono text-xs">{selected.code}</span> },
                  { label: "Department", value: selected.department },
                  { label: "Manager", value: managerName(selected.managerId) },
                  { label: "Work mode", value: titleCase(selected.workMode) },
                  { label: "Location", value: selected.location },
                  { label: "Joined", value: formatDate(selected.joinedAt) },
                ]}
              />
            </section>

            <Callout tone="info" title="Contact details not shown">
              Email address and phone number appear here only when supplied by a connected HR API. This preview record
              contains no contact details, so none are displayed.
            </Callout>

            <Callout tone="warning" title="Changes are disabled">
              {manageGuard.detail ?? "Editing and deactivation require an authenticated session and a write API."}
            </Callout>

            <PreviewFootnote>Preview data — this profile is a sample record.</PreviewFootnote>
          </>
        ) : null}
      </Drawer>
    </div>
  );
}
