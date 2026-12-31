import type { AttendanceDaySummary, AttendanceRecord, AttendanceStatus } from "@/lib/domain/types";
import { previewEmployees } from "@/lib/preview/employees";
import { seededRandom } from "@/lib/preview/seed";
import { isoDateOnly } from "@/lib/utils";

const PREVIEW_DAYS = 14;

/**
 * Generates a deterministic 14-day attendance sample for active/on-leave
 * employees. Excludes Sundays (weekly off). Preview-only.
 */
export function previewAttendance(now: Date = new Date()): AttendanceRecord[] {
  const employees = previewEmployees().filter((e) => e.status !== "inactive");
  const records: AttendanceRecord[] = [];

  for (let offset = PREVIEW_DAYS - 1; offset >= 0; offset--) {
    const day = new Date(now);
    day.setDate(day.getDate() - offset);
    if (day.getDay() === 0) continue;
    const date = isoDateOnly(day);

    for (const emp of employees) {
      const rng = seededRandom(`${emp.id}:${date}`);
      const roll = rng();
      let status: AttendanceStatus;
      if (emp.status === "on_leave") {
        status = "leave";
      } else if (roll < 0.022) {
        status = "absent";
      } else if (roll < 0.06) {
        status = "leave";
      } else if (roll < 0.1) {
        status = "remote";
      } else if (roll < 0.19) {
        status = "late";
      } else {
        status = "present";
      }

      const worksOnSite = status === "present" || status === "late" || status === "remote";
      const startHour = status === "late" ? 10 : 9;
      const startMinute = status === "late" ? 10 + Math.floor(rng() * 40) : Math.floor(rng() * 20);
      const checkIn = worksOnSite
        ? new Date(Date.UTC(day.getFullYear(), day.getMonth(), day.getDate(), startHour - 5, startMinute + 30)).toISOString()
        : null;
      const workedMinutes = worksOnSite
        ? status === "late"
          ? 420 + Math.floor(rng() * 40)
          : 480 + Math.floor(rng() * 45)
        : null;
      const checkOut =
        checkIn && workedMinutes
          ? new Date(new Date(checkIn).getTime() + workedMinutes * 60000).toISOString()
          : null;

      records.push({
        id: `att_${date}_${emp.id}`,
        employeeId: emp.id,
        employeeName: emp.name,
        department: emp.department,
        date,
        status,
        checkIn,
        checkOut,
        workedMinutes,
        note: status === "leave" ? (emp.status === "on_leave" ? "Approved leave" : "Planned leave") : undefined,
      });
    }
  }
  return records;
}

export function summarizeAttendance(records: AttendanceRecord[]): AttendanceDaySummary[] {
  const byDate = new Map<string, AttendanceDaySummary>();
  for (const r of records) {
    let s = byDate.get(r.date);
    if (!s) {
      s = { date: r.date, present: 0, late: 0, absent: 0, leave: 0, remote: 0, total: 0 };
      byDate.set(r.date, s);
    }
    s[r.status] += 1;
    s.total += 1;
  }
  return [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
}
