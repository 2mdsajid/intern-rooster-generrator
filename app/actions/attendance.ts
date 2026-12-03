"use server";

import type { AttendanceStatus } from "@prisma/client";
import { revalidateTag } from "next/cache";
import { requireRole } from "@/app/lib/auth";
import { dateFromInput } from "@/app/lib/dates";
import prisma from "@/app/lib/prisma";

const ALLOWED = new Set<AttendanceStatus>(["PRESENT", "ABSENT", "APPROVED_LEAVE", "SICK_LEAVE", "LATE", "HALF_DAY", "MAKEUP"]);

export async function markDailyAttendance(formData: FormData) {
  const admin = await requireRole("ADMIN");
  const day = String(formData.get("date") ?? "");
  const departmentId = Number(formData.get("departmentId"));
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !departmentId) return;

  const duties = await prisma.duty.findMany({
    where: {
      startDate: { lte: new Date(`${day}T23:59:59.999Z`) },
      endDate: { gte: dateFromInput(day) },
      subunit: { departmentId },
    },
    select: { id: true, internId: true },
  });

  const uniqueDuties = [...new Map(duties.map((duty) => [duty.internId, duty])).values()];
  await prisma.$transaction(async (tx) => {
    for (const duty of uniqueDuties) {
      const rawStatus = String(formData.get(`status_${duty.internId}`) ?? "");
      if (!ALLOWED.has(rawStatus as AttendanceStatus)) continue;
      const note = String(formData.get(`note_${duty.internId}`) ?? "").trim() || null;
      if (rawStatus === "PRESENT" && !note) {
        await tx.attendance.deleteMany({ where: { internId: duty.internId, date: dateFromInput(day) } });
      } else {
        await tx.attendance.upsert({
          where: { internId_date: { internId: duty.internId, date: dateFromInput(day) } },
          update: { status: rawStatus as AttendanceStatus, note, dutyId: duty.id, markedById: admin.id },
          create: { date: dateFromInput(day), status: rawStatus as AttendanceStatus, note, internId: duty.internId, dutyId: duty.id, markedById: admin.id },
        });
      }
    }
  });

  revalidateTag("cms-attendance");
  revalidateTag("cms-student");
  revalidateTag("cms-dashboard");
}
