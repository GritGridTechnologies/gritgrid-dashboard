"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpDown, Mail, MapPin, Phone, Plus, Search, UserRoundPen } from "lucide-react";
import type { Employee } from "@/lib/domain/types";
import { EMPLOYEE_STATUS_TONE } from "@/lib/ui/tones";
import { Avatar } from "@/components/ui/form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/form";
import { Drawer } from "@/components/ui/overlay";
import { EmptyState } from "@/components/ui/states";
import { Table, TableWrap, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { EmployeeForm } from "@/components/modules/employee-form";
import { formatDate, titleCase } from "@/lib/utils";

const PAGE_SIZE = 8;
type SortKey = "name" | "department" | "joinedAt" | "role";

export function EmployeeDirectory({
  employees,
  departments,
  canManage,
  permissionMessage,
}: {
  employees: Employee[];
  departments: string[];
  canManage: boolean;
  permissionMessage: string;
}) {
  const [query, setQuery] = useState("");
  const [dept, setDept] = useState("all");
  const [status, setStatus] = useState("all");
  const [sortKey, setSortKey] = useState<SortKey>("name");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Employee | null>(null);
  const [formTarget, setFormTarget] = useState<Employee | "new" | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = employees.filter((e) => {
      if (dept !== "all" && e.department !== dept) return false;
      if (status !== "all" && e.status !== status) return false;
      if (q && !`${e.name} ${e.email} ${e.role} ${e.department} ${e.location}`.toLowerCase().includes(q)) return false;
      return true;
    });
    list.sort((a, b) => {
      const av = String(a[sortKey] ?? "").toLowerCase();
      const bv = String(b[sortKey] ?? "").toLowerCase();
      return sortDir === "asc" ? av.localeCompare(bv) : bv.localeCompare(av);
    });
    return list;
  }, [employees, query, dept, status, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * PAGE_SIZE;
  const rows = filtered.slice(start, start + PAGE_SIZE);

  const updateFilter = (fn: () => void) => {
    fn();
    setPage(1);
  };

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setSortKey(key);
      setSortDir("asc");
    }
  };

  const clearFilters = () => {
    setQuery("");
    setDept("all");
    setStatus("all");
    setPage(1);
  };

  const hasFilters = Boolean(query) || dept !== "all" || status !== "all";
  const formEmployee = formTarget && formTarget !== "new" ? formTarget : undefined;

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-4 lg:flex-row lg:items-center">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" aria-hidden="true" />
          <Input
            aria-label="Search employees"
            placeholder="Search by name, email, role or location…"
            value={query}
            onChange={(e) => updateFilter(() => setQuery(e.target.value))}
            className="pl-9"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <Select aria-label="Filter by department" value={dept} onChange={(e) => updateFilter(() => setDept(e.target.value))} className="w-auto min-w-36">
            <option value="all">All departments</option>
            {departments.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </Select>
          <Select aria-label="Filter by status" value={status} onChange={(e) => updateFilter(() => setStatus(e.target.value))} className="w-auto min-w-32">
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="on_leave">On leave</option>
            <option value="probation">Probation</option>
            <option value="inactive">Inactive</option>
          </Select>
          <Select
            aria-label="Sort employees"
            value={`${sortKey}:${sortDir}`}
            onChange={(e) => {
              const [key, dir] = e.target.value.split(":") as [SortKey, "asc" | "desc"];
              setSortKey(key);
              setSortDir(dir);
            }}
            className="w-auto min-w-36"
          >
            <option value="name:asc">Name A–Z</option>
            <option value="name:desc">Name Z–A</option>
            <option value="department:asc">Department A–Z</option>
            <option value="role:asc">Role A–Z</option>
            <option value="joinedAt:desc">Newest joiners</option>
          </Select>
          <Button variant="primary" onClick={() => setFormTarget("new")} className="ml-auto">
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add employee
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-faint">
        <p role="status">
          Showing {filtered.length === 0 ? 0 : start + 1}–{Math.min(start + PAGE_SIZE, filtered.length)} of {filtered.length} employees
        </p>
        {hasFilters ? (
          <Button variant="ghost" size="sm" onClick={clearFilters}>
            Clear filters
          </Button>
        ) : null}
      </div>

      {rows.length === 0 ? (
        <EmptyState
          title="No employees match these filters"
          description="Adjust the search or filters to see more of the directory."
          action={<Button variant="secondary" size="sm" onClick={clearFilters}>Clear filters</Button>}
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-line bg-surface card-shadow">
          <TableWrap>
            <Table>
              <THead>
                <TR className="hover:bg-transparent">
                  <TH>
                    <button type="button" onClick={() => toggleSort("name")} className="inline-flex items-center gap-1 uppercase hover:text-ink">
                      Employee <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </TH>
                  <TH>
                    <button type="button" onClick={() => toggleSort("role")} className="inline-flex items-center gap-1 uppercase hover:text-ink">
                      Role <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </TH>
                  <TH>
                    <button type="button" onClick={() => toggleSort("department")} className="inline-flex items-center gap-1 uppercase hover:text-ink">
                      Department <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </TH>
                  <TH>Status</TH>
                  <TH>Location</TH>
                  <TH>
                    <button type="button" onClick={() => toggleSort("joinedAt")} className="inline-flex items-center gap-1 uppercase hover:text-ink">
                      Joined <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </TH>
                  <TH className="text-right">Actions</TH>
                </TR>
              </THead>
              <TBody>
                {rows.map((employee) => (
                  <TR key={employee.id}>
                    <TD>
                      <div className="flex items-center gap-3">
                        <Avatar name={employee.name} />
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-ink">{employee.name}</p>
                          <p className="truncate text-xs text-muted">{employee.email}</p>
                        </div>
                      </div>
                    </TD>
                    <TD className="text-muted">{employee.role}</TD>
                    <TD className="text-muted">{employee.department}</TD>
                    <TD>
                      <Badge tone={EMPLOYEE_STATUS_TONE[employee.status]}>{titleCase(employee.status)}</Badge>
                    </TD>
                    <TD className="text-muted">{employee.location}</TD>
                    <TD className="whitespace-nowrap font-mono text-xs text-muted">{formatDate(employee.joinedAt)}</TD>
                    <TD className="text-right">
                      <div className="inline-flex gap-1.5">
                        <Button variant="secondary" size="sm" onClick={() => setSelected(employee)}>
                          View
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => setFormTarget(employee)} aria-label={`Edit ${employee.name}`}>
                          <UserRoundPen className="h-3.5 w-3.5" aria-hidden="true" />
                        </Button>
                      </div>
                    </TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          </TableWrap>
          <div className="flex items-center justify-between gap-3 border-t border-line px-4 py-3">
            <p className="text-xs text-faint">
              Page {safePage} of {totalPages}
            </p>
            <div className="flex gap-2">
              <Button variant="secondary" size="sm" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={safePage <= 1}>
                Previous
              </Button>
              <Button variant="secondary" size="sm" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={safePage >= totalPages}>
                Next
              </Button>
            </div>
          </div>
        </div>
      )}

      <Drawer
        open={selected !== null}
        onClose={() => setSelected(null)}
        title={selected?.name ?? "Employee"}
        description={selected ? `${selected.role} · ${selected.department}` : undefined}
        footer={
          selected ? (
            <>
              <Link
                href={`/employees/${selected.id}`}
                className="inline-flex h-8 items-center rounded-lg border border-brand/25 bg-elevated px-3 text-xs font-semibold text-lavender transition-colors hover:border-brand/50 hover:bg-navy-2"
              >
                Full profile
              </Link>
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  setFormTarget(selected);
                  setSelected(null);
                }}
              >
                Edit employee
              </Button>
            </>
          ) : null
        }
      >
        {selected ? (
          <div className="space-y-5">
            <div className="flex items-center gap-3">
              <Avatar name={selected.name} size="lg" />
              <div>
                <p className="font-semibold text-ink">{selected.name}</p>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  <Badge tone={EMPLOYEE_STATUS_TONE[selected.status]}>{titleCase(selected.status)}</Badge>
                  <Badge tone="outline">{titleCase(selected.employmentType)}</Badge>
                </div>
              </div>
            </div>
            <dl className="grid gap-4 text-sm sm:grid-cols-2">
              <div className="rounded-lg border border-line bg-surface-2 p-3">
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-faint">Email</dt>
                <dd className="mt-1 flex items-center gap-2 break-all text-ink">
                  <Mail className="h-3.5 w-3.5 shrink-0 text-muted" aria-hidden="true" />
                  {selected.email}
                </dd>
              </div>
              <div className="rounded-lg border border-line bg-surface-2 p-3">
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-faint">Phone</dt>
                <dd className="mt-1 flex items-center gap-2 text-ink">
                  <Phone className="h-3.5 w-3.5 shrink-0 text-muted" aria-hidden="true" />
                  {selected.phone}
                </dd>
              </div>
              <div className="rounded-lg border border-line bg-surface-2 p-3">
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-faint">Location</dt>
                <dd className="mt-1 flex items-center gap-2 text-ink">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-muted" aria-hidden="true" />
                  {selected.location}
                </dd>
              </div>
              <div className="rounded-lg border border-line bg-surface-2 p-3">
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-faint">Joined</dt>
                <dd className="mt-1 font-mono text-xs text-ink">{formatDate(selected.joinedAt)}</dd>
              </div>
              <div className="rounded-lg border border-line bg-surface-2 p-3 sm:col-span-2">
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-faint">Reports to</dt>
                <dd className="mt-1 text-ink">{selected.managerName ?? "Not assigned"}</dd>
              </div>
            </dl>
            <p className="font-mono text-[11px] text-faint">Record ID: {selected.id}</p>
          </div>
        ) : null}
      </Drawer>

      <Drawer
        open={formTarget !== null}
        onClose={() => setFormTarget(null)}
        title={formTarget === "new" ? "Add employee" : "Edit employee"}
        description="Submitted to the backend employee API with server-side validation and audit logging."
      >
        {formTarget !== null ? (
          <EmployeeForm
            key={formTarget === "new" ? "new" : formTarget.id}
            employee={formEmployee}
            departments={departments}
            canManage={canManage}
            permissionMessage={permissionMessage}
            onCancel={() => setFormTarget(null)}
            onSaved={() => setFormTarget(null)}
          />
        ) : null}
      </Drawer>
    </div>
  );
}
