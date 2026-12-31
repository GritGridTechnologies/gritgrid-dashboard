"use client";

import { useMemo, useState } from "react";
import { CalendarCheck, CalendarRange, TriangleAlert } from "lucide-react";
import {
  Badge,
  Button,
  Callout,
  Card,
  CardHeader,
  PageHeader,
  PreviewBadge,
  PreviewFootnote,
  StatCard,
} from "@/components/ui/primitives";
import { DataTable, FilterBar, SearchInput, SegmentedControl, SelectFilter, Td, Th, Tr } from "@/components/ui/data";
import { EmptyState, StateView } from "@/components/ui/states";
import { can, guardAction, type Principal } from "@/lib/auth/permissions";
import type { AttendanceRecord, AttendanceStatus, Employee } from "@/lib/data/types";
import { attendanceStatusTone } from "@/lib/ui/tones";
import { cn, formatDate, titleCase } from "@/lib/utils";

type ViewMode = "day" | "week";

const CELL_ABBR: Record<AttendanceStatus, string> = {
  present: "P",
  late: "L",
  absent: "A",
  leave: "Lv",
};

const CELL_STYLE: Record<AttendanceStatus, string> = {
  present: "border-success/30 bg-success/10 text-success",
  late: "border-warning/30 bg-warning/10 text-warning",
  absent: "border-danger/35 bg-danger/10 text-danger",
  leave: "border-info/30 bg-info/10 text-info",
};

export function AttendanceView({
  principal,
  employees,
  records,
  dates,
  today,
}: {
  principal: Principal | null;
  employees: Employee[];
  records: AttendanceRecord[];
  dates: string[];
  today: string;
}) {
  const [mode, setMode] = useState<ViewMode>("day");
  const [selectedDate, setSelectedDate] = useState(today);
  const [department, setDepartment] = useState("all");
  const [employeeFilter, setEmployeeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const employeeById = useMemo(() => new Map(employees.map((employee) => [employee.id, employee])), [employees]);
  const attendanceEmployees = useMemo(() => {
    const withRecords = new Set(records.map((record) => record.employeeId));
    return employees.filter((employee) => withRecords.has(employee.id));
  }, [employees, records]);

  const departmentOptions = useMemo(
    () => Array.from(new Set(attendanceEmployees.map((employee) => employee.department))).sort().map((value) => ({ value, label: value })),
    [attendanceEmployees],
  );
  const employeeOptions = useMemo(
    () =>
      attendanceEmployees
        .filter((employee) => department === "all" || employee.department === department)
        .map((employee) => ({ value: employee.id, label: `${employee.name} · ${employee.code}` })),
    [attendanceEmployees, department],
  );
  const dateOptions = useMemo(
    () =>
      [...dates]
        .sort((a, b) => b.localeCompare(a))
        .map((value) => ({ value, label: `${formatDate(value)}${value === today ? " (today)" : ""}` })),
    [dates, today],
  );
  const sortedDates = useMemo(() => [...dates].sort(), [dates]);

  const scopedEmployees = useMemo(
    () =>
      attendanceEmployees.filter((employee) => {
        if (department !== "all" && employee.department !== department) return false;
        if (employeeFilter !== "all" && employee.id !== employeeFilter) return false;
        return true;
      }),
    [attendanceEmployees, department, employeeFilter],
  );

  const recordKey = (employeeId: string, date: string) => `${employeeId}|${date}`;
  const recordMap = useMemo(() => {
    const map = new Map<string, AttendanceRecord>();
    for (const record of records) {
      map.set(recordKey(record.employeeId, record.date), record);
    }
    return map;
  }, [records]);

  const dayRows = useMemo(() => {
    return scopedEmployees
      .map((employee) => ({ employee, record: recordMap.get(recordKey(employee.id, selectedDate)) ?? null }))
      .filter((row): row is { employee: Employee; record: AttendanceRecord } => row.record !== null)
      .filter((row) => statusFilter === "all" || row.record.status === statusFilter);
  }, [scopedEmployees, recordMap, selectedDate, statusFilter]);

  const daySummary = useMemo(() => {
    const base = scopedEmployees
      .map((employee) => recordMap.get(recordKey(employee.id, selectedDate)))
      .filter((record): record is AttendanceRecord => Boolean(record));
    const count = (status: AttendanceStatus) => base.filter((record) => record.status === status).length;
    return {
      total: base.length,
      present: count("present"),
      late: count("late"),
      absent: count("absent"),
      leave: count("leave"),
    };
  }, [scopedEmployees, recordMap, selectedDate]);

  const weekWindow = useMemo(() => {
    const end = selectedDate;
    const endIndex = sortedDates.indexOf(end);
    const startIndex = Math.max(0, (endIndex === -1 ? sortedDates.length - 1 : endIndex) - 6);
    return sortedDates.slice(startIndex, (endIndex === -1 ? sortedDates.length - 1 : endIndex) + 1);
  }, [selectedDate, sortedDates]);

  const exceptions = daySummary.late + daySummary.absent;
  const attendanceRate = daySummary.total > 0 ? Math.round(((daySummary.present + daySummary.late) / daySummary.total) * 100) : 0;
  const correctionGuard = guardAction(principal, "attendance.manage", { apiBacked: false });
  const forbidden = principal !== null && !can(principal, "preview.read");
  const status = forbidden ? "forbidden" : records.length === 0 ? "empty" : "ready";
  const filtersActive = department !== "all" || employeeFilter !== "all" || statusFilter !== "all";
  const resetFilters = () => {
    setDepartment("all");
    setEmployeeFilter("all");
    setStatusFilter("all");
  };

  const weekSummary = (employee: Employee) => {
    const counts: Record<AttendanceStatus, number> = { present: 0, late: 0, absent: 0, leave: 0 };
    for (const date of weekWindow) {
      const record = recordMap.get(recordKey(employee.id, date));
      if (record) counts[record.status] += 1;
    }
    return counts;
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Console / Attendance"
        title="Attendance"
        description="Daily and weekly attendance for active employees, with check-in and check-out times and exception highlighting for late arrivals and absences."
        meta={
          <>
            <PreviewBadge />
            <span className="text-xs text-muted">
              Sample window · {formatDate(sortedDates[0])} to {formatDate(sortedDates[sortedDates.length - 1])}
            </span>
          </>
        }
        actions={
          <Button variant="primary" lockReason={correctionGuard.reason ?? undefined}>
            Record correction
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Present" value={String(daySummary.present)} hint={formatDate(selectedDate)} tone="success" />
        <StatCard label="Late" value={String(daySummary.late)} hint="Beyond 15-minute grace window" tone="warning" />
        <StatCard label="Absent" value={String(daySummary.absent)} hint="No check-in recorded" tone="danger" />
        <StatCard label="On leave" value={String(daySummary.leave)} hint="Approved or weekly off" tone="info" />
        <StatCard label="Attendance rate" value={`${attendanceRate}%`} hint={`${daySummary.total} employees in scope`} tone="primary" />
      </div>

      {exceptions > 0 ? (
        <Callout tone="warning" title={`${exceptions} exception${exceptions === 1 ? "" : "s"} flagged`} icon={<TriangleAlert aria-hidden="true" className="h-4 w-4" />}>
          Late arrivals and absences for {formatDate(selectedDate)} are highlighted below for supervisor review. Corrections
          are disabled in preview.
        </Callout>
      ) : (
        <Callout tone="success" title="No exceptions flagged">
          Every employee in scope has a present or approved-leave record for {formatDate(selectedDate)}.
        </Callout>
      )}

      <StateView
        status={status}
        forbiddenDescription="Your role does not grant access to attendance records."
        emptyTitle="No attendance records"
        emptyDescription="Attendance records appear here once an attendance API is connected."
      >
        <Card>
          <div className="flex flex-col gap-3 px-4 pt-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <div>
              <h2 className="text-sm font-semibold text-foreground">Attendance register</h2>
              <p className="mt-1 text-xs text-muted">
                {mode === "day"
                  ? `Daily register for ${formatDate(selectedDate)}.`
                  : `Weekly matrix for ${formatDate(weekWindow[0])} to ${formatDate(weekWindow[weekWindow.length - 1])}.`}
              </p>
            </div>
            <SegmentedControl
              label="Attendance view"
              value={mode}
              onChange={setMode}
              options={[
                { value: "day", label: "Day" },
                { value: "week", label: "Week" },
              ]}
            />
          </div>
          <div className="mt-3" />
          <FilterBar onReset={resetFilters} showReset={filtersActive}>
            <SelectFilter label="Attendance date" allLabel={null} value={selectedDate} onChange={setSelectedDate} options={dateOptions} wide />
            <SelectFilter label="Filter by department" allLabel="All departments" value={department} onChange={(value) => { setDepartment(value); setEmployeeFilter("all"); }} options={departmentOptions} />
            <SelectFilter
              label="Filter by employee"
              allLabel="All employees"
              value={employeeFilter}
              onChange={(value) => {
                setEmployeeFilter(value);
                if (value !== "all") {
                  const employee = employeeById.get(value);
                  if (employee) setDepartment(employee.department);
                }
              }}
              options={employeeOptions}
            />
            {mode === "day" ? (
              <SelectFilter
                label="Filter by attendance status"
                allLabel="All statuses"
                value={statusFilter}
                onChange={setStatusFilter}
                options={(
                  ["present", "late", "absent", "leave"] as AttendanceStatus[]
                ).map((value) => ({ value, label: titleCase(value) }))}
              />
            ) : null}
          </FilterBar>

          {mode === "day" ? (
            dayRows.length === 0 ? (
              <div className="p-4 sm:p-5">
                <EmptyState
                  title="No attendance records match these filters"
                  description="Choose another date, employee or status, or reset the filters."
                  icon={<CalendarCheck aria-hidden="true" className="h-5 w-5" />}
                />
              </div>
            ) : (
              <DataTable caption={`Daily attendance for ${formatDate(selectedDate)}`} minWidth={820}>
                <thead>
                  <tr>
                    <Th>Employee</Th>
                    <Th>Department</Th>
                    <Th>Status</Th>
                    <Th>Check-in</Th>
                    <Th>Check-out</Th>
                    <Th>Note</Th>
                  </tr>
                </thead>
                <tbody>
                  {dayRows.map(({ employee, record }) => {
                    const isException = record.status === "late" || record.status === "absent";
                    return (
                      <Tr key={record.id} className={cn(isException && "bg-warning/[0.04]")}>
                        <Td>
                          <span className="block font-medium text-foreground">{employee.name}</span>
                          <span className="block font-mono text-[11px] text-faint">{employee.code}</span>
                        </Td>
                        <Td className="text-muted">{employee.department}</Td>
                        <Td>
                          <span className="flex flex-wrap items-center gap-1.5">
                            <Badge tone={attendanceStatusTone(record.status)} dot>
                              {titleCase(record.status)}
                            </Badge>
                            {isException ? <Badge tone="warning">Exception</Badge> : null}
                          </span>
                        </Td>
                        <Td className="font-mono text-xs text-muted">{record.checkIn ?? "—"}</Td>
                        <Td className="font-mono text-xs text-muted">{record.checkOut ?? "—"}</Td>
                        <Td className="max-w-[260px] text-xs text-muted">{record.note ?? "—"}</Td>
                      </Tr>
                    );
                  })}
                </tbody>
              </DataTable>
            )
          ) : scopedEmployees.length === 0 ? (
            <div className="p-4 sm:p-5">
              <EmptyState
                title="No employees in scope"
                description="Choose another department or employee to populate the weekly matrix."
                icon={<CalendarRange aria-hidden="true" className="h-5 w-5" />}
              />
            </div>
          ) : (
            <div className="overflow-x-auto scroll-thin">
              <table className="w-full border-collapse text-left text-sm" style={{ minWidth: 760 }}>
                <caption className="sr-only">
                  Weekly attendance matrix {formatDate(weekWindow[0])} to {formatDate(weekWindow[weekWindow.length - 1])}
                </caption>
                <thead>
                  <tr>
                    <Th>Employee</Th>
                    {weekWindow.map((date) => (
                      <Th key={date} className="text-center">
                        {new Intl.DateTimeFormat("en-GB", { weekday: "short", timeZone: "Asia/Kolkata" }).format(new Date(`${date}T12:00:00+05:30`))}
                        <span className="block normal-case tracking-normal text-muted">{formatDate(date).slice(0, 6)}</span>
                      </Th>
                    ))}
                    <Th>Tally</Th>
                  </tr>
                </thead>
                <tbody>
                  {scopedEmployees.map((employee) => {
                    const tally = weekSummary(employee);
                    return (
                      <Tr key={employee.id}>
                        <Td>
                          <span className="block font-medium text-foreground">{employee.name}</span>
                          <span className="block text-[11px] text-faint">{employee.department}</span>
                        </Td>
                        {weekWindow.map((date) => {
                          const record = recordMap.get(recordKey(employee.id, date));
                          if (!record) {
                            return (
                              <Td key={date} align="right" className="text-center text-xs text-faint">
                                —
                              </Td>
                            );
                          }
                          return (
                            <Td key={date} className="text-center">
                              <span
                                title={`${formatDate(date)}: ${titleCase(record.status)}`}
                                className={cn(
                                  "inline-flex h-6 min-w-8 items-center justify-center rounded-md border px-1.5 font-mono text-[11px] font-medium",
                                  CELL_STYLE[record.status],
                                )}
                              >
                                <span className="sr-only">{formatDate(date)}: {titleCase(record.status)}</span>
                                <span aria-hidden="true">{CELL_ABBR[record.status]}</span>
                              </span>
                            </Td>
                          );
                        })}
                        <Td className="whitespace-nowrap text-xs text-muted">
                          <span className="font-mono">{tally.present}P</span> · <span className="font-mono">{tally.late}L</span> ·{" "}
                          <span className="font-mono">{tally.absent}A</span> · <span className="font-mono">{tally.leave}Lv</span>
                        </Td>
                      </Tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 border-t border-border px-4 py-3 text-[11px] text-muted sm:px-5">
            <span className="font-mono text-faint">Legend</span>
            {(["present", "late", "absent", "leave"] as AttendanceStatus[]).map((status) => (
              <span key={status} className="inline-flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className={cn(
                    "inline-flex h-5 min-w-7 items-center justify-center rounded border px-1 font-mono text-[10px]",
                    CELL_STYLE[status],
                  )}
                >
                  {CELL_ABBR[status]}
                </span>
                {titleCase(status)}
              </span>
            ))}
            <span className="ml-auto hidden sm:inline">Abbreviations: P present · L late · A absent · Lv leave</span>
          </div>
          <PreviewFootnote>Preview data — sample attendance records for layout only.</PreviewFootnote>
        </Card>
      </StateView>
    </div>
  );
}
