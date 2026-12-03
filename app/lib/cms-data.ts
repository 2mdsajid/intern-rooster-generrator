import "server-only";

import { unstable_cache } from "next/cache";
import prisma from "./prisma";
import { dateFromInput, endOfInputDay } from "./dates";

export const getCachedStudents = unstable_cache(
  async () => prisma.intern.findMany({
    where: { userId: { not: null } },
    include: {
      user: { select: { email: true, isActive: true, createdAt: true } },
      duties: { select: { id: true } },
      attendance: { select: { date: true, status: true } },
    },
    orderBy: { name: "asc" },
  }),
  ["cms-students"],
  { tags: ["cms-students"], revalidate: 300 },
);

export const getCachedStudent = unstable_cache(
  async (id: number) => prisma.intern.findUnique({
    where: { id },
    include: {
      user: { select: { email: true, isActive: true, createdAt: true } },
      duties: {
        include: { subunit: { include: { department: true } } },
        orderBy: { startDate: "asc" },
      },
      attendance: { orderBy: { date: "desc" } },
      leaveRequests: { orderBy: { createdAt: "desc" } },
    },
  }),
  ["cms-student"],
  { tags: ["cms-students", "cms-student"], revalidate: 300 },
);

export const getCachedDepartments = unstable_cache(
  async () => prisma.department.findMany({
    include: { subunits: { orderBy: { name: "asc" } } },
    orderBy: { name: "asc" },
  }),
  ["cms-departments"],
  { tags: ["cms-departments", "cms-schedules"], revalidate: 3600 },
);

export const getCachedDailyRoster = unstable_cache(
  async (departmentId: number, day: string) => prisma.duty.findMany({
    where: {
      startDate: { lte: endOfInputDay(day) },
      endDate: { gte: dateFromInput(day) },
      subunit: { departmentId },
    },
    include: {
      subunit: { include: { department: true } },
      intern: {
        include: {
          user: { select: { email: true, isActive: true } },
          attendance: { where: { date: dateFromInput(day) }, take: 1 },
        },
      },
    },
    orderBy: [{ subunit: { name: "asc" } }, { intern: { name: "asc" } }],
  }),
  ["cms-daily-roster"],
  { tags: ["cms-attendance", "cms-schedules", "cms-students"], revalidate: 60 },
);

export const getCachedPendingLeaves = unstable_cache(
  async () => prisma.leaveRequest.findMany({
    where: { status: "PENDING" },
    include: { intern: { include: { user: { select: { email: true } } } } },
    orderBy: { createdAt: "asc" },
  }),
  ["cms-pending-leaves"],
  { tags: ["cms-leaves"], revalidate: 60 },
);

export const getCachedAdminSummary = unstable_cache(
  async (day: string) => {
    const start = dateFromInput(day);
    const end = endOfInputDay(day);
    const [activeStudents, attendanceRecords, pendingLeaves, duties, regions] = await Promise.all([
      prisma.intern.count({ where: { user: { isActive: true } } }),
      prisma.attendance.findMany({ where: { date: start }, select: { internId: true, status: true } }),
      prisma.leaveRequest.count({ where: { status: "PENDING" } }),
      prisma.duty.findMany({
        where: { startDate: { lte: end }, endDate: { gte: start } },
        select: { internId: true, subunit: { select: { department: { select: { id: true, name: true } } } } },
      }),
      prisma.intern.groupBy({
        by: ["region"],
        where: { user: { isActive: true }, region: { not: null } },
        _count: true,
        orderBy: { _count: { region: "desc" } },
      }),
    ]);
    const departmentCounts = new Map<number, { name: string; interns: Set<number> }>();
    for (const duty of duties) {
      const department = duty.subunit.department;
      const entry = departmentCounts.get(department.id) ?? { name: department.name, interns: new Set<number>() };
      entry.interns.add(duty.internId);
      departmentCounts.set(department.id, entry);
    }
    const scheduledStudentIds = new Set(duties.map((duty) => duty.internId));
    const effectiveAttendance: Record<string, number> = { PRESENT: scheduledStudentIds.size };
    for (const record of attendanceRecords) {
      if (!scheduledStudentIds.has(record.internId)) continue;
      effectiveAttendance.PRESENT = Math.max(0, effectiveAttendance.PRESENT - 1);
      effectiveAttendance[record.status] = (effectiveAttendance[record.status] ?? 0) + 1;
    }
    return {
      activeStudents,
      pendingLeaves,
      attendance: effectiveAttendance,
      departments: [...departmentCounts.entries()].map(([id, value]) => ({ id, name: value.name, count: value.interns.size })),
      regions: regions.map((item) => ({ name: item.region ?? "Not set", count: item._count })),
      scheduledToday: scheduledStudentIds.size,
    };
  },
  ["cms-admin-summary"],
  { tags: ["cms-dashboard", "cms-attendance", "cms-leaves", "cms-schedules", "cms-students"], revalidate: 60 },
);
