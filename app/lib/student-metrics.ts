import type { AttendanceStatus } from "@prisma/client";
import { dateKey, inclusiveDays, todayKey, type DateValue } from "./dates";

type DutyPeriod = { startDate: DateValue; endDate: DateValue };
type AttendanceRecord = { date: DateValue; status: AttendanceStatus };

export function calculateStudentMetrics(duties: DutyPeriod[], attendance: AttendanceRecord[]) {
  const scheduled = new Set(duties.flatMap((duty) => inclusiveDays(duty.startDate, duty.endDate)));
  const today = todayKey();
  const completedScheduledDays = [...scheduled].filter((day) => day < today).length;
  const remainingDays = [...scheduled].filter((day) => day >= today).length;
  const attendanceByDay = new Map(attendance.map((item) => [dateKey(item.date), item.status]));
  let presentDays = 0;
  let missedDays = 0;
  let approvedLeaveDays = 0;
  for (const day of scheduled) {
    if (day > today) continue;
    const status = attendanceByDay.get(day) ?? "PRESENT";
    if (status === "ABSENT") missedDays += 1;
    else if (status === "HALF_DAY") { presentDays += 0.5; missedDays += 0.5; }
    else if (status === "APPROVED_LEAVE" || status === "SICK_LEAVE") approvedLeaveDays += 1;
    else presentDays += 1;
  }

  return {
    totalScheduledDays: scheduled.size,
    completedScheduledDays,
    remainingDays,
    missedDays,
    presentDays,
    approvedLeaveDays,
    attendanceMarkedDays: attendance.length,
  };
}

export function isCurrentDuty(duty: DutyPeriod, now = new Date()) {
  const current = dateKey(now);
  return dateKey(duty.startDate) <= current && dateKey(duty.endDate) >= current;
}
