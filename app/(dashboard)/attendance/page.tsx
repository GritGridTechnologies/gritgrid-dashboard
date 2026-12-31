import type { Metadata } from "next";
import { getPrincipal } from "@/lib/api/auth";
import {
  ATTENDANCE_DATES,
  PREVIEW_ATTENDANCE,
  PREVIEW_EMPLOYEES,
  PREVIEW_TODAY,
} from "@/lib/data/preview";
import { AttendanceView } from "@/components/modules/attendance-view";

export const metadata: Metadata = { title: "Attendance" };

export default async function AttendancePage() {
  const principal = await getPrincipal();
  return (
    <AttendanceView
      principal={principal}
      employees={PREVIEW_EMPLOYEES}
      records={PREVIEW_ATTENDANCE}
      dates={ATTENDANCE_DATES}
      today={PREVIEW_TODAY}
    />
  );
}
