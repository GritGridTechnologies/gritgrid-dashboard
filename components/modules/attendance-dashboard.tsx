"use client";

import { useMemo, useState } from "react";
import { CalendarCheck, Clock3, UserMinus, Users } from "lucide-react";
import type { AttendanceRecord } from "@/lib/domain/types";
import { ATTENDANCE_TONE } from "@/lib/ui/tones";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { StatCard } from "@/components/ui/stat-card";
import { Select } from "@/components/ui/form";
import { EmptyState } from "@/components/ui/states";
import { Table, TableWrap, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { ChartCard } from "@/components/charts/chart-card";
import { AttendanceTrendChart, SimpleBarChart } from "@/components/charts/charts";
import { formatDate, formatPercent, formatTime, titleCase } from "@/lib/utils";

export function AttendanceDashboard({ records }: { records: AttendanceRecord[] }) {
  const dates = useMemo(() => [...new Set(records.map((r) => r.date))].sort().reverse(), [records]);
  const departments = useMemo(() => [...new Set(records.map((r) => r.department))].sort(), [records]);
  const employees = useMemo(
    () =>
      [...new Map(records.map((r) => [r.employeeId, r.employeeName])).entries()]
        .map(([id, name]) => ({ id, name }))
        .sort((a, b) => a.name.localeCompare(b.name)),
    [records],
  );

  const [date, setDate] = useState(dates[0] ?? "all");
  const [dept, setDept] = useState("all");
  const [employeeId, setEmployeeId] = useState("all");
  const [status, setStatus] = useState("all");

  const scoped = useMemo(
    () =>
      records.filter(
        (r) => (dept === "all" || r.department === dept) && (employeeId === "all" || r.employeeId === employeeId),
      ),
    [records, dept, employeeId],
  );

  const filtered = useMemo(
    () => scoped.filter((r) => (date === "all" || r.date === date) && (status === "all" || r.status === status)),
    [scoped, date, status],
  );

  const counts = useMemo(() => {
    const c = { present: 0, late: 0, absent: 0, leave: 0, remote: 0 };
    for (const r of filtered) c[r.status] += 1;
    return c;
  }, [filtered]);

  const total = filtered.length;
  const presentShare = total ? ((counts.present + counts.late + counts.remote) / total) * 100 : 0;

  const trend = useMemo(() => {
    const byDate = new Map<string, { total: number; in: number }>();
    for (const r of scoped) {
      const entry = byDate.get(r.date) ?? { total: 0, in: 0 };
      entry.total += 1;
      if (r.status === "present" || r.status === "late" || r.status === "remote") entry.in += 1;
      byDate.set(r.date, entry);
    }
    return [...byDate.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([d, v]) => ({ date: d, presentPct: v.total ? Number(((v.in / v.total) * 100).toFixed(1)) : 0 }));
  }, [scoped]);

  const statusData = useMemo(
    () => [
      { name: "Present", value: counts.present },
      { name: "Late", value: counts.late },
      { name: "Remote", value: counts.remote },
      { name: "On leave", value: counts.leave },
      { name: "Absent", value: counts.absent },
    ].filter((d) => d.value > 0),
    [counts],
  );

  const rows = useMemo(
    () => [...filtered].sort((a, b) => b.date.localeCompare(a.date) || a.employeeName.localeCompare(b.employeeName)),
    [filtered],
  );

  const hasFilters = date !== "all" || dept !== "all" || employeeId !== "all" || status !== "all";
  const reset = () => {
    setDate("all");
    setDept("all");
    setEmployeeId("all");
    setStatus("all");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-4 lg:flex-row lg:items-end">
        <div className="grid flex-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="block text-xs font-semibold text-ink">
            Date
            <Select value={date} onChange={(e) => setDate(e.target.value)} className="mt-1.5">
              <option value="all">All dates in window</option>
              {dates.map((d) => (
                <option key={d} value={d}>{formatDate(d)}</option>
              ))}
            </Select>
          </label>
          <label className="block text-xs font-semibold text-ink">
            Department
            <Select value={dept} onChange={(e) => setDept(e.target.value)} className="mt-1.5">
              <option value="all">All departments</option>
              {departments.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </Select>
          </label>
          <label className="block text-xs font-semibold text-ink">
            Employee
            <Select value={employeeId} onChange={(e) => setEmployeeId(e.target.value)} className="mt-1.5">
              <option value="all">All employees</option>
              {employees.map((e) => (
                <option key={e.id} value={e.id}>{e.name}</option>
              ))}
            </Select>
          </label>
          <label className="block text-xs font-semibold text-ink">
            Status
            <Select value={status} onChange={(e) => setStatus(e.target.value)} className="mt-1.5">
              <option value="all">All statuses</option>
              <option value="present">Present</option>
              <option value="late">Late</option>
              <option value="remote">Remote</option>
              <option value="leave">On leave</option>
              <option value="absent">Absent</option>
            </Select>
          </label>
        </div>
        {hasFilters ? (
          <Button variant="ghost" size="sm" onClick={reset}>
            Reset filters
          </Button>
        ) : null}
      </div>

      <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Attendance rate"
          value={formatPercent(presentShare, 1)}
          hint={`${counts.present + counts.late + counts.remote} of ${total} records`}
          icon={<CalendarCheck className="h-4 w-4" aria-hidden="true" />}
          tone={presentShare >= 90 ? "emerald" : "gold"}
        />
        <StatCard label="Present" value={counts.present} hint={`${counts.remote} remote`} icon={<Users className="h-4 w-4" aria-hidden="true" />} tone="emerald" />
        <StatCard label="Late arrivals" value={counts.late} hint="After shift start" icon={<Clock3 className="h-4 w-4" aria-hidden="true" />} tone="warn" />
        <StatCard label="Absent / leave" value={`${counts.absent} / ${counts.leave}`} hint="Absent / approved leave" icon={<UserMinus className="h-4 w-4" aria-hidden="true" />} tone={counts.absent > 0 ? "danger" : "neutral"} />
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        <ChartCard
          className="lg:col-span-3"
          title="Attendance rate over time"
          description="Reflects department and employee filters; the date filter is ignored here so the trend stays visible."
        >
          {trend.length === 0 ? (
            <p className="py-16 text-center text-sm text-muted">No attendance data for the current selection.</p>
          ) : (
            <AttendanceTrendChart data={trend} />
          )}
        </ChartCard>
        <ChartCard className="lg:col-span-2" title="Status breakdown" description="Selected date range and filters.">
          {statusData.length === 0 ? (
            <p className="py-16 text-center text-sm text-muted">No records match the filters.</p>
          ) : (
            <SimpleBarChart data={statusData} ariaLabel="Attendance records by status" />
          )}
        </ChartCard>
      </div>

      {rows.length === 0 ? (
        <EmptyState
          title="No attendance records match these filters"
          description="Try widening the date range or clearing the employee and status filters."
          action={<Button variant="secondary" size="sm" onClick={reset}>Reset filters</Button>}
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-line bg-surface card-shadow">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
            <p className="text-sm font-semibold text-ink">Attendance records</p>
            <p className="text-xs text-faint" role="status">
              {rows.length} record{rows.length === 1 ? "" : "s"}
              {rows.length > 100 ? " · showing the first 100" : ""}
            </p>
          </div>
          <TableWrap>
            <Table>
              <THead>
                <TR className="hover:bg-transparent">
                  <TH>Employee</TH>
                  <TH>Department</TH>
                  <TH>Date</TH>
                  <TH>Status</TH>
                  <TH>Check-in</TH>
                  <TH>Check-out</TH>
                  <TH>Worked</TH>
                  <TH>Note</TH>
                </TR>
              </THead>
              <TBody>
                {rows.slice(0, 100).map((r) => (
                  <TR key={r.id}>
                    <TD className="font-medium text-ink">{r.employeeName}</TD>
                    <TD className="text-muted">{r.department}</TD>
                    <TD className="whitespace-nowrap font-mono text-xs text-muted">{formatDate(r.date)}</TD>
                    <TD>
                      <Badge tone={ATTENDANCE_TONE[r.status]}>{titleCase(r.status)}</Badge>
                    </TD>
                    <TD className="font-mono text-xs text-muted">{r.checkIn ? formatTime(r.checkIn) : "—"}</TD>
                    <TD className="font-mono text-xs text-muted">{r.checkOut ? formatTime(r.checkOut) : "—"}</TD>
                    <TD className="font-mono text-xs text-muted">
                      {r.workedMinutes !== null ? `${Math.floor(r.workedMinutes / 60)}h ${r.workedMinutes % 60}m` : "—"}
                    </TD>
                    <TD className="text-xs text-muted">{r.note ?? "—"}</TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          </TableWrap>
        </div>
      )}
    </div>
  );
}
